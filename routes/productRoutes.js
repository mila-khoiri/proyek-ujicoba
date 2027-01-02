const express = require('express');
const router = express.Router();
const connectDB = require('../config/db');
const mongoose = require('mongoose');
const {upload} = require('../config/cloudinary');
const Product = require('../models/Product');
const verifyToken = require('../middleware/auth');

function isValidObjectId(id) {
    return mongoose.Types.ObjectId.isValid(id);
}

router.get('/', async(req, res) => {
    try {
        await connectDB();
        const {category, search} = req.query;
        const filter = {};

        if(category && category !== 'all') {
            filter.category = category.trim().toLowerCase();
        }

        if(search && search.trim() !== '') {
        const safeRegex = new RegExp(search.trim(), 'i');
        filter.$or = [{name: safeRegex}, {description: safeRegex}];
        }

        const products = await Product.find(filter).sort({createdAt: -1});
        return res.json(products);
    } catch(error) {
        console.error('Error GET products:', error);
        return res.status(500).json({message: error.message});
    }
});

router.get('/:id', async(req, res) => {
    try {
        await connectDB();

        if(!isValidObjectId(req.params.id)) {
            return res.status(404).json({message: 'Produk tidak ditemukan'});
        }

        const product = await Product.findById(req.params.id);
        if(!product) {
            return res.status(404).json({message: 'Produk tidak ditemukan'});
        }

        return res.json(product);
    } catch(error) {
        return res.status(500).json({message: error.message});
    }
});

router.post('/', verifyToken, upload.single('image'), async(req, res) => {
    try {
        await connectDB();

        const {name, price, description, category} = req.body;
        const numericPrice = Number(price);

        if(!name || !name.trim()) {
            return res.status(400).json({message: 'Nama produk wajib diisi'});
        }

        if(Number.isNaN(numericPrice) || numericPrice < 0) {
            return res.status(400).json({message: 'Harga produk harus berupa angka valid'});
        }
        if(!description || !description.trim()) {
            return res.status(400).json({message: 'Deskripsi produk wajib diisi'});
        }

        const imageUrl = req.file && req.file.path ? req.file.path : '';
        if(!imageUrl) {
            return res.status(400).json({message: 'Gambar produk wajib diunggah'});
        }

        const newProduct = new Product({
            name: name.trim(),
            price: numericPrice,
            description: description.trim(),
            category: category && category.trim() ? category.trim().toLowerCase() : 'umum',
            imageUrl,
        });

        const savedProduct = await newProduct.save();
        return res.status(201).json(savedProduct);
    } catch(error) {
        console.error('Error POST product:', error);
        return res.status(500).json({message: error.message});
    }
});

router.delete('/:id', verifyToken, async (req, res) => {
    try {
        await connectDB();

        if(!isValidObjectId(req.params.id)) {
            return res.status(400).json({message: 'ID prosuk tidak valid'});
        }

        const deletedProduct = await Product.findByIdAndDelete(req.params.id);
        if(!deletedProduct) {
            return res.status(404).json({message: 'Produk tidak ditemukan'});
        }

        return res.json({message: 'Produk berhasil dihapus'});
    } catch(error) {
        return res.status(500).json({message: error.message});
    }
});

router.put('/:id', verifyToken, upload.single('image'), async (req, res) => {
    try {
        await connectDB();

        if(!isValidObjectId(req.params.id)){
            return res.status(400).json({message: 'ID produk tidak valid'});
        }

        const {name, price, description, category} = req.body;
        const updateData = {};
        
        if(name !== undefined) {
            if(!String(name).trim()) {
                return res.status(400).json({message: 'Nama produk tidak boleh kosong'});
            }
            updateData.name = String(name).trim();
        }

        if(price !== undefined) {
            const numericPrice = Number(price);
            if(Number.isNaN(numericPrice) || numericPrice < 0) {
                return res.status(400).json({message: 'Harga produk harus berupa angka valid'});
            }
            updateData.price = numericPrice;
        }

        if(description !== undefined) {
            updateData.description = String(description).trim();
        }

        if(category !== undefined && String(category).trim() !== '') {
            updateData.category = String(category).trim().toLowerCase();
        }

        if(req.file && req.file.path) {
            updateData.imageUrl = req.file.path;
        }
        
        const updatedProduct = await Product.findByIdAndUpdate(
            req.params.id,
            updateData,
            {new: true, runValidators: true}
        );

        if(!updatedProduct) {
            return res.status(404).json({message: 'Produk tidak ditemukan'});
        }

        return res.json(updatedProduct);
    } catch(error) {
        console.error('Error PUT product:', error);
        return res.status(500).json({message: error.message});
    }
});

router.use((err, req, res, next) => {
    if(err && err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({message: 'Ukuran gambar maksimal 5 MB'});
    }
    return next(err);
});

module.exports = router;
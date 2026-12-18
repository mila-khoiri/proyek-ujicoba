const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
    name: {type: String, required: [true, 'Nama produk wajib diisi'], trim: true,},
    price: {type: Number, required: [true, 'Harga produk wajib diisi'], min: [0, 'Harga tidak boleh negatif'],},
    description: {type: String, required: [true, 'Deskripsi produk wajib diisi'], trim: true,},
    category: {type: String, trim: true, lowercase: true, default: 'umum',},
    imageUrl: {type: String, required: [true, 'Gambar produk wajib diunggah'], trim: true,},
}, {timestamps: true});

module.exports = mongoose.model('Product', productSchema);
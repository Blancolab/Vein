const mongoose = require('mongoose');

const ProductoSchema = new mongoose.Schema({
    codigo:           { type: String, required: true, unique: true },
    descripcion:      { type: String, required: true },
    tipo:             { type: String, enum: ['renta', 'consumible'], required: true },
    referencia:       { type: String, default: '' },
    lote:             { type: String, default: '' },
    caducidad:        { type: String, default: '' },
    precioBase:       { type: Number, default: 0 },
    precioSanAngel:   { type: Number, default: 0 },
    precioStarMedica: { type: Number, default: 0 },
});

ProductoSchema.index({ descripcion: 'text', referencia: 'text' });

const RemisionSchema = new mongoose.Schema({
    folio:    { type: String, unique: true, required: true },
    paciente: String,
    medico:   String,
    hospital: { type: String, required: true },
    proveedor: String,
    convenio:  String,
    episodio:  String,
    habitacion: String,
    fecha:    { type: Date, default: Date.now },
    tipo:     { type: String, enum: ['consumibles','rentas','mixta'], default: 'mixta' },
    productos_utilizados: [{
        producto_id:    { type: mongoose.Schema.Types.ObjectId, ref: 'Producto' },
        descripcion:    String,
        referencia:     String,
        lote:           { type: String, default: 'S/L' },
        caducidad:      String,
        cantidad:       { type: Number, default: 1 },
        precio_aplicado: Number,
    }],
    total: Number,
}, { timestamps: true });

// Reposición: lista de artículos a reponer post-cirugía
const ReposicionSchema = new mongoose.Schema({
    folio_remision: String,
    fecha:   { type: Date, default: Date.now },
    estado:  { type: String, enum: ['pendiente','repuesto'], default: 'pendiente' },
    items: [{
        descripcion:  String,
        referencia:   String,
        lote:         String,
        caducidad:    String,
        cantidad:     { type: Number, default: 1 },
        repuesto:     { type: Boolean, default: false },
    }]
}, { timestamps: true });

const Producto   = mongoose.model('Producto',   ProductoSchema);
const Remision   = mongoose.model('Remision',   RemisionSchema);
const Reposicion = mongoose.model('Reposicion', ReposicionSchema);

module.exports = { Producto, Remision, Reposicion };

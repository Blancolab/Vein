const express = require('express');
const cors    = require('cors');
const mongoose = require('mongoose');
require('dotenv').config();
const { Producto, Remision, Reposicion } = require('./models');

const app = express();

app.use(cors({ origin:'*', methods:['GET','POST','PUT','DELETE','OPTIONS'], optionsSuccessStatus:200 }));
app.use(express.json());

mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('✅ MongoDB Atlas conectado'))
    .catch(err => console.error('❌ Error MongoDB:', err));

// ── PRODUCTOS ──────────────────────────────────────────────────────────────

app.get('/api/productos/buscar', async (req, res) => {
    try {
        const q = (req.query.q || '').trim();
        const filtro = q ? { $or: [
            { descripcion: { $regex: q, $options: 'i' } },
            { referencia:  { $regex: q, $options: 'i' } },
            { codigo:      { $regex: q, $options: 'i' } },
        ]} : {};
        res.json(await Producto.find(filtro).limit(100));
    } catch (e) { res.status(500).json({ error: e.message }); }
});

app.put('/api/productos/:id', async (req, res) => {
    try {
        const p = await Producto.findByIdAndUpdate(req.params.id, req.body, { returnDocument:'after' });
        res.json(p);
    } catch (e) { res.status(500).json({ error: e.message }); }
});

app.delete("/api/productos/:id", async (req, res) => {
    try {
        await Producto.findByIdAndDelete(req.params.id);
        res.json({ ok: true });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

app.post("/api/productos", async (req, res) => {
    try {
        const existe = await Producto.findOne({ codigo: req.body.codigo });
        if (existe) return res.json({ ok:true, producto:existe, nuevo:false });
        const p = await Producto.create(req.body);
        res.status(201).json({ ok:true, producto:p, nuevo:true });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── REMISIONES ─────────────────────────────────────────────────────────────

app.post('/api/remisiones', async (req, res) => {
    try {
        const { folio, paciente, medico, hospital, proveedor, convenio,
                episodio, habitacion, total, productos, tipo } = req.body;

        // Folio siempre único — combina episodio + timestamp
        const folioFinal = (episodio && episodio.trim())
            ? episodio.trim() + '-' + Date.now()
            : 'F-' + Date.now();

        // Hospital requerido — usar 'Sin especificar' si viene vacío
        const hospitalFinal = (hospital && hospital.trim()) ? hospital.trim() : 'Sin especificar';

        const remision = await Remision.create({
            folio: folioFinal,
            paciente:   paciente   || '',
            medico:     medico     || '',
            hospital:   hospitalFinal,
            proveedor:  proveedor  || '',
            convenio:   convenio   || '',
            episodio:   episodio   || '',
            habitacion: habitacion || '',
            total:      total      || 0,
            tipo:       tipo       || 'mixta',
            productos_utilizados: (productos || []).map(p => ({
                producto_id:     p.producto_id     || null,
                descripcion:     p.descripcion     || '',
                referencia:      p.referencia      || '',
                lote:            p.lote            || 'S/L',
                caducidad:       p.caducidad       || '',
                precio_aplicado: p.precio_aplicado || 0,
                cantidad:        p.cantidad        || 1,
            }))
        });

        // Reposición automática solo para consumibles
        const itemsRepo = (productos || [])
            .filter(p => p.tipo_item !== 'renta')
            .map(p => ({
                descripcion: p.descripcion || '',
                referencia:  p.referencia  || '',
                lote:        p.lote        || '',
                caducidad:   p.caducidad   || '',
                cantidad:    p.cantidad    || 1,
                repuesto:    false
            }));

        if (itemsRepo.length > 0) {
            await Reposicion.create({ folio_remision: remision.folio, items: itemsRepo });
        }

        res.status(201).json({ ok:true, remision });
    } catch (e) {
        console.error('❌ Error remisión:', e.message);
        res.status(500).json({ error: e.message });
    }
});

app.get('/api/remisiones', async (req, res) => {
    try {
        res.json(await Remision.find().sort({ createdAt:-1 }).limit(50));
    } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── REPOSICIONES ───────────────────────────────────────────────────────────

app.get('/api/reposiciones', async (req, res) => {
    try {
        res.json(await Reposicion.find({ estado:'pendiente' }).sort({ createdAt:-1 }));
    } catch (e) { res.status(500).json({ error: e.message }); }
});

app.put('/api/reposiciones/:repoId/item/:itemId', async (req, res) => {
    try {
        const repo = await Reposicion.findById(req.params.repoId);
        if (!repo) return res.status(404).json({ error:'No encontrado' });
        const item = repo.items.id(req.params.itemId);
        if (item) item.repuesto = req.body.repuesto;
        if (repo.items.every(i => i.repuesto)) repo.estado = 'repuesto';
        await repo.save();
        res.json({ ok:true });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

app.put('/api/reposiciones/:repoId', async (req, res) => {
    try {
        const repo = await Reposicion.findById(req.params.repoId);
        if (!repo) return res.status(404).json({ error:'No encontrado' });
        if (req.body.items) repo.items = req.body.items;
        await repo.save();
        res.json({ ok:true });
    } catch (e) { res.status(500).json({ error: e.message }); }
});

app.listen(5001, () => console.log('🚀 Backend activo en puerto 5001'));
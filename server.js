const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url'); // Importamos el módulo URL nativo de Node.js

const puerto = 3000;

const server = http.createServer((req, res) => {
    // Extrae solo la ruta limpia (pathname) ignorando los parámetros ?tipo=...
    const urlParseada = url.parse(req.url, true);
    
    // CORRECCIÓN: Le indicamos al servidor que busque los archivos dentro de la carpeta 'frontend'
    let filePath = './frontend' + urlParseada.pathname;
    
    // Si la ruta apunta a la raíz de la carpeta frontend, cargamos el index.html
    if (filePath === './frontend/') filePath = './frontend/index.html';

    const extname = String(path.extname(filePath)).toLowerCase();
    const mimeTypes = {
        '.html': 'text/html',
        '.js': 'text/javascript',
        '.css': 'text/css',
        '.json': 'application/json',
        '.png': 'image/png',
        '.jpg': 'image/jpg',
        '.svg': 'image/svg+xml'
    };

    const contentType = mimeTypes[extname] || 'application/octet-stream';

    fs.readFile(filePath, (error, content) => {
        if (error) {
            res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
            res.end('Archivo no encontrado: ' + filePath);
        } else {
            res.writeHead(200, { 'Content-Type': contentType });
            res.end(content, 'utf-8');
        }
    });
});

server.listen(puerto, () => {
    console.log(`Servidor corriendo con éxito en http://localhost:${puerto}`);
    console.log(`Ahora puedes activar ngrok con: ./ngrok http ${puerto}`);
});
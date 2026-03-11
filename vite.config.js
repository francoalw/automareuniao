import { defineConfig } from 'vite';
import laravel from 'laravel-vite-plugin';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
    plugins: [
        laravel({
            // Verifique se esses arquivos existem exatamente com esses nomes nessas pastas
            input: ['resources/css/app.css', 'resources/js/main.tsx'], 
            refresh: true,
        }),
        react(),
        tailwindcss(),
    ],
    resolve: {
        alias: {
            // Forma mais moderna de resolver o caminho do "@" no Vite
            '@': fileURLToPath(new URL('./resources/js', import.meta.url)),
        },
    },
    // Adicione isso para garantir que o erro de "process is not defined" suma de vez
    define: {
        'process.env': {},
    },
});
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' deixa o build (pasta dist/) funcionar em qualquer pasta ou hospedagem estática.
export default defineConfig({
  plugins: [react()],
  base: './',
  server: { port: 5173, open: true },
});

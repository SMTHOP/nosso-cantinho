import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    // Sem source maps em produção: não expõe o código-fonte original.
    sourcemap: false,
  },
});

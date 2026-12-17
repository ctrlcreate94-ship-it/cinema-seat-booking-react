import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/cinema-seat-booking-react/',
  plugins: [react()],
});

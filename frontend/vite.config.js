import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // 프론트에서 /api/* 로 호출하면, 백엔드(5000)로 프록시
      '/api': 'http://localhost:5000',
    },
  },
})
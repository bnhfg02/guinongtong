import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [react(), tailwindcss()],
  
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  
  server: {
    port: 5173,
    host: '127.0.0.1',
    open: false,
    cors: true,
    proxy: {
      '/uploads': 'http://127.0.0.1:3001',
      '/api': {
        target: 'http://127.0.0.1:3001',
        changeOrigin: true,
        secure: false,
        configure: (proxy, options) => {
          proxy.on('error', (err, req, res) => {
            console.log('proxy error', err);
          });
          proxy.on('proxyReq', (proxyReq, req, res) => {
            console.log('Proxying:', req.method, req.url, '→ http://127.0.0.1:3001');
          });
        },
      },
    },
  },
  
  build: {
    target: ['es2020', 'edge90', 'firefox88', 'chrome90', 'safari14'],
    
    outDir: 'dist',
    assetsDir: 'assets',
    
    sourcemap: process.env.NODE_ENV === 'development' ? 'inline' : false,
    
    minify: 'oxc',
    
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react') || id.includes('react-dom') || id.includes('react-router')) {
              return 'vendor'
            }
            if (id.includes('antd') || id.includes('@ant-design')) {
              return 'antd'
            }
            if (id.includes('echarts')) {
              return 'echarts'
            }
            if (id.includes('i18next') || id.includes('react-i18next')) {
              return 'i18n'
            }
            if (id.includes('zustand') || id.includes('axios')) {
              return 'utils'
            }
          }
        },
        
        chunkFileNames: 'assets/js/[name]-[hash].js',
        entryFileNames: 'assets/js/[name]-[hash].js',
        assetFileNames: 'assets/[name].[hash][extname]',
      },
    },
    
    chunkSizeWarningLimit: 1000,
    
    reportCompressedSize: true,
  },
  
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-router-dom',
      'antd',
      '@ant-design/icons',
      'i18next',
      'react-i18next',
      'zustand',
      'axios',
      'echarts',
      'echarts-for-react',
      'react-draggable',
    ],
  },
  
  css: {
    preprocessorOptions: {},
    postcss: {},
    devSourcemap: true,
  },
})

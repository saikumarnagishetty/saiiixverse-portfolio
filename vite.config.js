import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
// Two pages while the new design is being looked at: the live one and /new/.
export default defineConfig({plugins:[react()],build:{rollupOptions:{input:{main:'index.html',new:'new/index.html'}},chunkSizeWarningLimit:900}});

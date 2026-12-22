import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ command, mode, isPreview }) => {
  const exportImportEnabled =
    command === 'serve' &&
    !isPreview &&
    mode === 'development' &&
    loadEnv(mode, '.', 'export_import_enabled').export_import_enabled === 'true'

  return {
    plugins: [react()],
    define: { __EXPORT_IMPORT_ENABLED__: exportImportEnabled },
    server: {
      port: 5173,
      host: true,
    },
  }
})

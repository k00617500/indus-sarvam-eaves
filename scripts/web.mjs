// Development server with the sign reader's files in place.
import { spawn } from 'node:child_process'
import './ocr.mjs'

spawn('npx expo start --web', { stdio: 'inherit', shell: true })
  .on('exit', code => process.exit(code ?? 0))

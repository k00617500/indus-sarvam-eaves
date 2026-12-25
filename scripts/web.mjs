// Development server with the sign reader's files in place.
import { spawn } from 'node:child_process'
import { packs } from './ocr.mjs'

spawn('npx expo start --web', { stdio: 'inherit', shell: true, env: { ...process.env, EXPO_PUBLIC_OCR_PACKS: JSON.stringify(packs) } })
  .on('exit', code => process.exit(code ?? 0))

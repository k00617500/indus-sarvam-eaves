// Lets plain Node run the server's TypeScript files, which import each other without endings.
import { registerHooks } from 'node:module'
registerHooks({
  resolve(specifier,ctx,next) {
    if (specifier.startsWith('.') && !/\.(ts|json)$/.test(specifier) && ctx.parentURL?.endsWith('.ts'))
      return next(specifier+'.ts',ctx)
    return next(specifier,ctx)
  }
})

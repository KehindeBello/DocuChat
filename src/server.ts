import { config } from './config/env';
import { logger } from './config/logger';
import { app } from './app'

const PORT = config.PORT;

app.listen(PORT, () => {
  console.log(`Server is running: http://localhost:${PORT} ✅`)
})

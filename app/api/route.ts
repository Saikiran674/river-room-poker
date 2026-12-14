import {env} from 'cloudflare:workers'
import {handleRequest} from './handler'

export function POST(req: Request) {
  return handleRequest(req, (env as any).DB)
}

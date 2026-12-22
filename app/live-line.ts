// The room's open socket, shared so a game can pass live positions without storing them.
import type { Socket } from 'socket.io-client'
let line: Socket | null = null
const ears = new Set<(name: string, pose: number[]) => void>()
export function wire(socket: Socket) {
  line = socket
  socket.on('surf', (name: string, pose: number[]) =>
    ears.forEach((f) => f(name, pose)),
  )
  return () => {
    if (line === socket) line = null
  }
}
export const sendPose = (pose: number[]) => {
  if (line?.connected) line.volatile.emit('surf', pose)
}
export function onPose(f: (name: string, pose: number[]) => void) {
  ears.add(f)
  return () => {
    ears.delete(f)
  }
}

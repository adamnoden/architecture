import { reviewRoomUse, type RoomUseRequest, type RoomUseResponse } from './room-use-review.js'

self.addEventListener('message', (event: MessageEvent<RoomUseRequest>) => {
  const { requestId, roomUse } = event.data
  try {
    self.postMessage({ requestId, review: reviewRoomUse(roomUse.basis, roomUse.intent) } satisfies RoomUseResponse)
  } catch (error) {
    self.postMessage({ requestId, error: error instanceof Error ? error.message : String(error) } satisfies RoomUseResponse)
  }
})

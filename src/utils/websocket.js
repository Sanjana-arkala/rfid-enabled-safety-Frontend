export function createDashboardWebSocket({
  onOpen,
  onMessage,
  onClose,
  onError,
}) {
  const wsUrl = "ws://127.0.0.1:8000/ws";

  let socket = null;
  let reconnectTimer = null;
  let shouldReconnect = true;
  let reconnectAttempts = 0;

  const maxReconnectDelay = 10000;

  const connect = () => {
    socket = new WebSocket(wsUrl);

    socket.onopen = () => {
      console.log("Dashboard WebSocket connected");

      reconnectAttempts = 0;

      if (onOpen) {
        onOpen();
      }
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        if (onMessage) {
          onMessage(data);
        }
      } catch (error) {
        console.error("Invalid WebSocket message:", event.data);
      }
    };

    socket.onerror = (error) => {
      console.error("Dashboard WebSocket error:", error);

      if (onError) {
        onError(error);
      }
    };

    socket.onclose = () => {
      console.log("Dashboard WebSocket closed");

      if (onClose) {
        onClose();
      }

      if (!shouldReconnect) {
        return;
      }

      const delay = Math.min(
        1000 * 2 ** reconnectAttempts,
        maxReconnectDelay
      );

      reconnectAttempts += 1;

      reconnectTimer = setTimeout(() => {
        connect();
      }, delay);
    };
  };

  connect();

  return {
    close: () => {
      shouldReconnect = false;

      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
      }

      if (socket) {
        socket.close();
      }
    },
  };
}
import { showRealtimeAlert } from "./alertNotifications";

let socket = null;

export const createDashboardWebSocket = ({
  onOpen,
  onMessage,
  onClose,
  onError,
}) => {
  const connect = () => {
    socket = new WebSocket("ws://127.0.0.1:8000/ws");

    socket.onopen = () => {
      console.log("WebSocket connected");

      if (onOpen) {
        onOpen();
      }
    };

    socket.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);

        const alertEvents = [
          "alert_created",
          "alerts_escalated",
          "fire_alarm_triggered",
          "reader_status_changed",
          "buffered_event_created",
          "man_down",
          "restricted_zone",
        ];

        if (
          alertEvents.includes(data.type) ||
          data.alert_created
        ) {
          showRealtimeAlert(data);
        }

        if (onMessage) {
          onMessage(data);
        }
      } catch (error) {
        console.error("WebSocket parse error:", error);
      }
    };

    socket.onerror = (error) => {
      console.error("WebSocket error:", error);

      if (onError) {
        onError(error);
      }
    };

    socket.onclose = () => {
      console.log("WebSocket disconnected");

      if (onClose) {
        onClose();
      }

      setTimeout(() => {
        console.log("Reconnecting WebSocket...");
        connect();
      }, 3000);
    };
  };

  connect();

  return () => {
    if (socket) {
      socket.close();
    }
  };
};
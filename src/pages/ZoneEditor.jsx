import { useCallback, useEffect, useState } from "react";

import {
  MapContainer,
  ImageOverlay,
  Polygon,
  Rectangle,
  Circle,
  Popup,
  useMap,
} from "react-leaflet";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet-draw/dist/leaflet.draw.css";
import "leaflet-draw";

import api from "../api/axios";
import facilityMapImage from "../assets/facility-map-bg.png";

const imageBounds = [
  [0, 0],
  [100, 100],
];

function shapeToPayload(layer) {
  if (layer instanceof L.Circle) {
    const center = layer.getLatLng();

    return {
      geofence_type: "circle",
      coordinates: {
        center: [center.lat, center.lng],
        radius: layer.getRadius(),
      },
    };
  }

  if (layer instanceof L.Rectangle) {
    const bounds = layer.getBounds();

    return {
      geofence_type: "rectangle",
      coordinates: {
        bounds: [
          [bounds.getSouthWest().lat, bounds.getSouthWest().lng],
          [bounds.getNorthEast().lat, bounds.getNorthEast().lng],
        ],
      },
    };
  }

  if (layer instanceof L.Polygon) {
    const points = layer.getLatLngs()[0].map((point) => [
      point.lat,
      point.lng,
    ]);

    return {
      geofence_type: "polygon",
      coordinates: { points },
    };
  }

  return null;
}

function createLayerFromZone(zone) {
  if (!zone?.coordinates || !zone?.geofence_type) {
    return null;
  }

  if (zone.geofence_type === "polygon") {
    return L.polygon(zone.coordinates.points);
  }

  if (zone.geofence_type === "rectangle") {
    return L.rectangle(zone.coordinates.bounds);
  }

  if (zone.geofence_type === "circle") {
    return L.circle(zone.coordinates.center, {
      radius: zone.coordinates.radius,
    });
  }

  return null;
}

function DrawControl({
  selectedZone,
  onShapeChanged,
  onShapeDeleted,
}) {
  const map = useMap();

  useEffect(() => {
    const drawnItems = new L.FeatureGroup();
    map.addLayer(drawnItems);

    const drawControl = new L.Control.Draw({
      edit: {
        featureGroup: drawnItems,
      },
      draw: {
        polyline: false,
        marker: false,
        circlemarker: false,
        polygon: true,
        rectangle: true,
        circle: true,
      },
    });

    map.addControl(drawControl);

    const createdHandler = (event) => {
      drawnItems.clearLayers();

      const layer = event.layer;
      drawnItems.addLayer(layer);

      const payload = shapeToPayload(layer);

      if (payload) {
        onShapeChanged(payload);
      }
    };

    const editedHandler = (event) => {
      event.layers.eachLayer((layer) => {
        const payload = shapeToPayload(layer);

        if (payload) {
          onShapeChanged(payload);
        }
      });
    };

    const deletedHandler = () => {
      onShapeDeleted();
    };

    map.on(L.Draw.Event.CREATED, createdHandler);
    map.on(L.Draw.Event.EDITED, editedHandler);
    map.on(L.Draw.Event.DELETED, deletedHandler);

    return () => {
      map.off(L.Draw.Event.CREATED, createdHandler);
      map.off(L.Draw.Event.EDITED, editedHandler);
      map.off(L.Draw.Event.DELETED, deletedHandler);
      map.removeControl(drawControl);
      map.removeLayer(drawnItems);
    };
  }, [map, onShapeChanged, onShapeDeleted]);

  useEffect(() => {
    const editableLayers = [];

    map.eachLayer((layer) => {
      if (layer instanceof L.FeatureGroup) {
        editableLayers.push(layer);
      }
    });

    const drawnItems = editableLayers[0];

    if (!drawnItems) return;

    drawnItems.clearLayers();

    const layer = createLayerFromZone(selectedZone);

    if (layer) {
      drawnItems.addLayer(layer);

      const payload = shapeToPayload(layer);

      if (payload) {
        onShapeChanged(payload);
      }
    }
  }, [map, selectedZone, onShapeChanged]);

  return null;
}

function ZoneEditor() {
  const [zones, setZones] = useState([]);
  const [selectedZoneId, setSelectedZoneId] = useState("");
  const [selectedShape, setSelectedShape] = useState(null);
  const [message, setMessage] = useState("");

  const selectedZone = zones.find(
    (zone) => String(zone.id) === String(selectedZoneId)
  );

  const fetchZones = async () => {
    try {
      const response = await api.get("/zones/");
      setZones(response.data);
    } catch (error) {
      console.error(error);
      setMessage("Failed to load zones");
    }
  };

  useEffect(() => {
    fetchZones();
  }, []);

  const handleShapeChanged = useCallback((shape) => {
    setSelectedShape(shape);
    setMessage("Shape ready. Click Save Geofence.");
  }, []);

  const handleShapeDeleted = useCallback(() => {
    setSelectedShape(null);
    setMessage(
      "Shape removed from editor. Use Delete Saved Geofence to remove it from database."
    );
  }, []);

  const saveGeofence = async () => {
    if (!selectedZoneId) {
      setMessage("Please select a zone first.");
      return;
    }

    if (!selectedShape) {
      setMessage("Please draw or edit a shape first.");
      return;
    }

    try {
      await api.put(`/zones/${selectedZoneId}/geofence`, selectedShape);

      setMessage("Geofence saved successfully.");
      fetchZones();
    } catch (error) {
      console.error(error);
      setMessage("Failed to save geofence.");
    }
  };

  const deleteSavedGeofence = async () => {
    if (!selectedZoneId) {
      setMessage("Please select a zone first.");
      return;
    }

    try {
      await api.delete(`/zones/${selectedZoneId}/geofence`);

      setSelectedShape(null);
      setMessage("Saved geofence deleted successfully.");

      fetchZones();
    } catch (error) {
      console.error(error);
      setMessage("Failed to delete saved geofence.");
    }
  };

  const renderSavedZone = (zone) => {
    if (!zone.coordinates || !zone.geofence_type) {
      return null;
    }

    if (String(zone.id) === String(selectedZoneId)) {
      return null;
    }

    if (zone.geofence_type === "polygon") {
      return (
        <Polygon key={zone.id} positions={zone.coordinates.points}>
          <Popup>
            <strong>{zone.zone_name}</strong>
            <br />
            {zone.zone_type}
          </Popup>
        </Polygon>
      );
    }

    if (zone.geofence_type === "rectangle") {
      return (
        <Rectangle key={zone.id} bounds={zone.coordinates.bounds}>
          <Popup>
            <strong>{zone.zone_name}</strong>
            <br />
            {zone.zone_type}
          </Popup>
        </Rectangle>
      );
    }

    if (zone.geofence_type === "circle") {
      return (
        <Circle
          key={zone.id}
          center={zone.coordinates.center}
          radius={zone.coordinates.radius}
        >
          <Popup>
            <strong>{zone.zone_name}</strong>
            <br />
            {zone.zone_type}
          </Popup>
        </Circle>
      );
    }

    return null;
  };

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Geofence Zone Editor</h1>
          <p className="page-subtitle">
            Draw, edit, resize, save, and delete polygon, rectangle, and circle
            geofences.
          </p>
        </div>
      </div>

      <div className="card">
        <div className="form-row">
          <div className="form-group">
            <label>Select Zone</label>

            <select
              value={selectedZoneId}
              onChange={(e) => {
                setSelectedZoneId(e.target.value);
                setSelectedShape(null);
                setMessage("Zone selected. Existing geofence is editable on map.");
              }}
            >
              <option value="">Select Zone</option>

              {zones.map((zone) => (
                <option key={zone.id} value={zone.id}>
                  {zone.zone_code} - {zone.zone_name}
                </option>
              ))}
            </select>
          </div>

          <button className="btn-primary" onClick={saveGeofence}>
            Save Geofence
          </button>

          <button
            type="button"
            onClick={deleteSavedGeofence}
            style={{
              background: "#ef4444",
              color: "white",
              border: "none",
              padding: "10px 14px",
              borderRadius: "10px",
              cursor: "pointer",
              fontWeight: "700",
              marginLeft: "10px",
            }}
          >
            Delete Saved Geofence
          </button>
        </div>

        {message && <p className="form-message">{message}</p>}
      </div>

      <div className="card">
        <div style={{ width: "100%", height: "650px" }}>
          <MapContainer
            crs={L.CRS.Simple}
            bounds={imageBounds}
            minZoom={-2}
            style={{ width: "100%", height: "100%" }}
          >
            <ImageOverlay url={facilityMapImage} bounds={imageBounds} />

            {zones.map((zone) => renderSavedZone(zone))}

            <DrawControl
              selectedZone={selectedZone}
              onShapeChanged={handleShapeChanged}
              onShapeDeleted={handleShapeDeleted}
            />
          </MapContainer>
        </div>
      </div>
    </div>
  );
}

export default ZoneEditor;
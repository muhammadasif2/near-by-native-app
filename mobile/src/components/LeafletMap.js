import { useEffect, useRef, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { SITE_URL } from '../api';
import { colors } from '../theme';
import { leafletCss, leafletJs } from './leaflet-source';

// Place names come from public data, so they are only ever set as text, never as HTML.
const page = `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no">
<style>${leafletCss} html,body,#map{height:100%;margin:0}.pop{border:0;background:none;padding:0;font:600 14px sans-serif;color:${colors.primary}}</style>
</head><body><div id="map"></div><script>${leafletJs}</script><script>
var send = function (message) { window.ReactNativeWebView.postMessage(JSON.stringify(message)); };
var map = L.map('map');
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>'
}).addTo(map);
var layer = L.layerGroup().addTo(map);
var shown = {};
map.on('click', function (e) { send({ type: 'pick', latitude: e.latlng.lat, longitude: e.latlng.lng }); });
var at = function (p) { return [p.latitude, p.longitude]; };
window.draw = function (data) {
  layer.clearLayers();
  var view = JSON.stringify([data.center, data.zoom]);
  if (view !== shown.view) { map.setView(at(data.center), shown.zoom === data.zoom ? map.getZoom() : data.zoom); }
  shown.view = view; shown.zoom = data.zoom;
  if (data.user) {
    L.circleMarker(at(data.user), { radius: 7, color: '#fff', weight: 3, fillColor: '#228be6', fillOpacity: 1 }).addTo(layer);
  }
  data.places.forEach(function (place) {
    var marker = L.circleMarker(at(place.coordinates), { radius: 9, color: '#fff', weight: 2, fillColor: '#c92a2a', fillOpacity: 1 }).addTo(layer);
    var label = document.createElement('button');
    label.className = 'pop';
    label.textContent = place.name + (data.openable ? ' ›' : '');
    label.onclick = function () { send({ type: 'place', ref: place.ref }); };
    marker.bindPopup(label);
  });
  if (data.path) {
    var line = L.polyline(data.path.map(at), { color: '${colors.primary}', weight: 5 }).addTo(layer);
    var route = JSON.stringify([data.path[0], data.path[data.path.length - 1]]);
    if (route !== shown.route) { map.fitBounds(line.getBounds(), { padding: [30, 30] }); shown.route = route; }
  }
};
send({ type: 'ready' });
</script></body></html>`;

// OpenStreetMap's tile servers require each app to identify itself.
const USER_AGENT = 'NearbyNow/1.0 (mobile app)';

export default function LeafletMap({ center, user, places, path, delta, onPlace, onPick, height, style }) {
  const web = useRef(null);
  const [ready, setReady] = useState(false);
  const data = JSON.stringify({
    center,
    user,
    places: places.map(({ ref, name, coordinates }) => ({ ref, name, coordinates })),
    path: path?.length ? path : null,
    zoom: Math.min(17, Math.max(3, Math.round(Math.log2(360 / delta)))),
    openable: Boolean(onPlace),
  });

  useEffect(() => {
    if (ready) web.current?.injectJavaScript(`window.draw(${data}); true;`);
  }, [ready, data]);

  const receive = ({ nativeEvent }) => {
    const message = JSON.parse(nativeEvent.data);
    if (message.type === 'ready') setReady(true);
    if (message.type === 'pick') onPick?.({ latitude: message.latitude, longitude: message.longitude });
    if (message.type === 'place') {
      const place = places.find((p) => p.ref === message.ref);
      if (place) onPlace?.(place);
    }
  };

  return (
    <View style={[styles.box, { height }, style]}>
      <WebView
        ref={web}
        originWhitelist={['*']}
        source={{ html: page, baseUrl: SITE_URL }}
        userAgent={USER_AGENT}
        onMessage={receive}
        nestedScrollEnabled
        // Links in the map (attribution) open in the phone's browser, not inside the map.
        onShouldStartLoadWithRequest={(request) => {
          if (!request.url.startsWith('https://www.openstreetmap.org')) return true;
          Linking.openURL(request.url);
          return false;
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({ box: { borderRadius: 12, overflow: 'hidden' } });

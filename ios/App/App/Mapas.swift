import Capacitor
import MapKit

/// Le pregunta a los mapas de Apple qué cafés hay en Ensenada en este momento. Sin cuenta, sin clave y sin pedir la ubicación.
@objc(MapasPlugin)
class MapasPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "MapasPlugin", jsName = "Mapas"
    let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "cafes", returnType: CAPPluginReturnPromise), CAPPluginMethod(name: "buscar", returnType: CAPPluginReturnPromise)]

    /// Apple contesta pocos por pregunta: la ciudad se recorre por pedazos.
    private static let pedazos: [(Double, Double, Double)] = [(31.8665, -116.6215, 700), (31.866, -116.607, 700), (31.857, -116.612, 700), (31.880, -116.622, 900), (31.862, -116.590, 1000), (31.848, -116.598, 900), (31.834, -116.598, 1000), (31.805, -116.592, 2200), (31.888, -116.690, 2000), (31.722, -116.572, 2500), (32.07, -116.60, 8000), (31.98, -116.65, 5000)]

    private static func pasar(_ m: MKMapItem) -> [String: Any]? {
        guard let n = m.name else { return nil }
        let p = m.placemark, c = p.coordinate
        var s: [String: Any] = ["nombre": n, "lat": (c.latitude * 1e5).rounded() / 1e5, "lon": (c.longitude * 1e5).rounded() / 1e5]
        let dir = [p.thoroughfare, p.subThoroughfare].compactMap { $0 }.joined(separator: " ")
        if !dir.isEmpty { s["dir"] = dir }
        if let t = m.phoneNumber { s["tel"] = t }
        if let u = m.url?.absoluteString { s["web"] = u }
        if m.pointOfInterestCategory == .cafe { s["giro"] = "cafe" }
        return s
    }
    @objc func cafes(_ call: CAPPluginCall) {
        Task {
            var vistos = Set<String>(), sitios: [[String: Any]] = [], contestaron = 0
            func suma(_ l: [MKMapItem]) { for m in l { guard let s = Self.pasar(m) else { continue }; if vistos.insert("\(s["nombre"]!)\(s["lat"]!)").inserted { sitios.append(s) } } }
            for z in Self.pedazos {
                let c = CLLocationCoordinate2D(latitude: z.0, longitude: z.1)
                let r = MKLocalPointsOfInterestRequest(center: c, radius: z.2)
                r.pointOfInterestFilter = MKPointOfInterestFilter(including: [.cafe])
                if let l = try? await MKLocalSearch(request: r).start() { contestaron += 1; suma(l.mapItems) }
                let b = MKLocalSearch.Request()
                b.naturalLanguageQuery = "café"; b.resultTypes = .pointOfInterest
                b.region = MKCoordinateRegion(center: c, latitudinalMeters: z.2 * 2, longitudinalMeters: z.2 * 2)
                if let l = try? await MKLocalSearch(request: b).start() { contestaron += 1; suma(l.mapItems) }
            }
            if contestaron == 0 { call.reject("Los mapas no contestaron") } else { call.resolve(["sitios": sitios]) }
        }
    }
    @objc func buscar(_ call: CAPPluginCall) {
        let b = MKLocalSearch.Request()
        b.naturalLanguageQuery = "\(call.getString("texto") ?? "") Ensenada"; b.resultTypes = .pointOfInterest
        b.region = MKCoordinateRegion(center: CLLocationCoordinate2D(latitude: 31.86, longitude: -116.61), latitudinalMeters: 24000, longitudinalMeters: 24000)
        Task {
            let l = try? await MKLocalSearch(request: b).start()
            call.resolve(["sitios": (l?.mapItems ?? []).prefix(6).compactMap(Self.pasar)])
        }
    }
}

class Puente: CAPBridgeViewController {
    override func capacitorDidLoad() { bridge?.registerPluginInstance(MapasPlugin()) }
}

import Foundation

struct Cafe: Decodable { let id: String; let nombre: String; let zona: String; let dir: String?; let fb: String?; let foto: String?; let fondo: String?; let caja: [Double]?; let seguro: Double?; let fuera: String?; let duda: Bool? }
struct Lista: Decodable { let revisado: String; let cafes: [Cafe] }

enum Cafes {
    static let enLinea = URL(string: "https://maurongas.github.io/sobremesa/datos/cafes.json")!

    private static func bajar(_ url: URL) async -> Data? {
        var p = URLRequest(url: url, cachePolicy: .reloadRevalidatingCacheData, timeoutInterval: 9)
        p.httpMethod = "GET"
        guard let (d, r) = try? await URLSession.shared.data(for: p), (r as? HTTPURLResponse)?.statusCode == 200 else { return nil }
        return d
    }
    /// La lista nueva de la página o, si no hay internet, la copia que viene adentro. Gana la más reciente, igual que en la app.
    static func lista(copia: URL?) async -> [Cafe] {
        let dentro = copia.flatMap { try? Data(contentsOf: $0) }.flatMap { try? JSONDecoder().decode(Lista.self, from: $0) }
        let nueva = await bajar(enLinea).flatMap { try? JSONDecoder().decode(Lista.self, from: $0) }
        if let n = nueva, n.revisado >= (dentro?.revisado ?? "") { return n.cafes }
        return dentro?.cafes ?? []
    }
    /// La misma cuenta que `cafeDeHoy` en src/lib/datos.ts: así el widget y la app enseñan el mismo.
    static func deHoy(_ cafes: [Cafe], _ fecha: Date = Date()) -> Cafe? {
        let l = cafes.filter { $0.fuera == nil && $0.duda != true && $0.foto == "fb" && ($0.seguro ?? 1) >= 0.5 }.sorted { $0.id < $1.id }
        guard !l.isEmpty else { return nil }
        var utc = Calendar(identifier: .gregorian); utc.timeZone = TimeZone(identifier: "UTC")!
        let d = Calendar.current.dateComponents([.year, .month, .day], from: fecha)
        let dia = Int(utc.date(from: DateComponents(year: d.year, month: d.month, day: d.day))!.timeIntervalSince1970 / 86400)
        return l[(dia * 7919) % l.count]
    }
    static func foto(_ c: Cafe) async -> Data? {
        guard let fb = c.fb, let u = URL(string: "https://graph.facebook.com/\(fb)/picture?width=600&height=600") else { return nil }
        return await bajar(u)
    }
}

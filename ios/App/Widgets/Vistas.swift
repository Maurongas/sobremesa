import ImageIO
import SwiftUI
import WidgetKit

/// Las piezas de papel de la app, en el widget.
enum Papel {
    static let rojo = Color(red: 165 / 255, green: 15 / 255, blue: 34 / 255), azul = Color(red: 10 / 255, green: 76 / 255, blue: 1), tinta = Color(red: 11 / 255, green: 11 / 255, blue: 12 / 255), postit = Color(red: 1, green: 224 / 255, blue: 113 / 255), gris = Color(red: 0.4, green: 0.4, blue: 0.42)
    nonisolated(unsafe) static var raiz: URL? = Bundle.main.resourceURL
    static func color(_ hex: String) -> Color { let n = Int(hex.dropFirst(), radix: 16) ?? 0xffffff; return Color(red: Double(n >> 16 & 255) / 255, green: Double(n >> 8 & 255) / 255, blue: Double(n & 255) / 255) }
    static func cartel(_ s: CGFloat) -> Font { .custom("LeagueGothic-Regular", fixedSize: s) }
    static func mano(_ s: CGFloat) -> Font { .custom("CoveredByYourGrace", fixedSize: s) }
    static func imagen(_ d: Data, _ px: Int = 700) -> CGImage? {
        guard let s = CGImageSourceCreateWithData(d as CFData, nil) else { return nil }
        return CGImageSourceCreateThumbnailAtIndex(s, 0, [kCGImageSourceCreateThumbnailFromImageAlways: true, kCGImageSourceThumbnailMaxPixelSize: px, kCGImageSourceCreateThumbnailWithTransform: true] as CFDictionary)
    }
    static func dibujo(_ n: String) -> Image {
        guard let u = raiz?.appendingPathComponent("\(n).png"), let d = try? Data(contentsOf: u), let c = imagen(d, 1100) else { return Image(systemName: "cup.and.saucer.fill") }
        return Image(decorative: c, scale: 1).resizable()
    }
    /// Parte un nombre en renglones parejos.
    static func renglones(_ t: String, _ ancho: Int, _ max: Int = 3) -> [String] {
        var l: [String] = []
        for p in t.split(separator: " ").map(String.init) { if let u = l.last, u.count + p.count + 1 <= ancho || l.count == max { l[l.count - 1] = u + " " + p } else { l.append(p) } }
        return l
    }
}
extension Image { func enColor() -> some View { Group { if #available(iOS 18.0, macOS 15.0, *) { self.widgetAccentedRenderingMode(.fullColor) } else { self } } } }

struct Mar: View { let ancho: CGFloat; var body: some View { Papel.dibujo("mar").enColor().frame(width: ancho, height: ancho * 400 / 1100) } }
struct Tira: View { let t: String; let s: CGFloat; var body: some View { Text(t).font(.system(size: s, weight: .bold)).foregroundStyle(.white).lineLimit(1).minimumScaleFactor(0.7).padding(.horizontal, s * 0.45).padding(.vertical, s * 0.14).background(Papel.tinta) } }
struct Nota: View { let t: String; let s: CGFloat; var body: some View { Text(t).font(Papel.mano(s)).foregroundStyle(Papel.tinta).fixedSize().frame(height: s * 1.05).padding(.horizontal, s * 0.5).padding(.vertical, s * 0.16).background { Papel.postit.shadow(color: .black.opacity(0.3), radius: 2, y: 1.5) }.rotationEffect(.degrees(-3)) } }
struct Huecas: View { let s: CGFloat; var body: some View { HStack(spacing: s * 0.1) { ForEach(0..<5, id: \.self) { i in Papel.dibujo("hueca").enColor().frame(width: s, height: s).rotationEffect(.degrees(Double((i * 7) % 5) * 5 - 10)) } } } }
/// Un renglón de cartel. League Gothic trae mucho aire arriba y abajo: aquí se le quita para que los renglones queden apretados.
struct Renglon: View { let t: String; let s: CGFloat; var body: some View { Text(t).font(Papel.cartel(s)).foregroundStyle(Papel.rojo).lineLimit(1).minimumScaleFactor(0.5).fixedSize(horizontal: false, vertical: true).frame(height: s * 0.9) } }

/// «Registrar un café»: la taza de cartón navega en el mar de plumón.
struct RegistrarVista: View {
    var body: some View {
        GeometryReader { g in
            let w = g.size.width, h = g.size.height, largo = w > h * 1.5, taza = h * (largo ? 0.94 : 0.56), mar = w * (largo ? 1.06 : 1.6), letra = h * (largo ? 0.35 : 0.245)
            ZStack {
                Color.white
                Papel.dibujo("taza").enColor().frame(width: taza, height: taza).rotationEffect(.degrees(-8)).position(x: w * (largo ? 0.68 : 0.42), y: h * (largo ? 0.5 : 0.73))
                Mar(ancho: mar).position(x: w / 2, y: h * (largo ? 0.77 : 0.8) + mar * 200 / 1100)
                VStack(alignment: largo ? .leading : .center, spacing: letra * 0.1) { Renglon(t: "¿A CUÁL", s: letra); Renglon(t: "FUIMOS?", s: letra) }.fixedSize().frame(width: w, height: h, alignment: largo ? .topLeading : .top).offset(x: largo ? h * 0.14 : 0, y: h * (largo ? 0.08 : 0.055))
                Papel.dibujo("estrella").enColor().frame(width: h * 0.33, height: h * 0.33).rotationEffect(.degrees(10)).position(x: w * (largo ? 0.885 : 0.8), y: h * (largo ? 0.27 : 0.77))
            }.frame(width: w, height: h).clipped()
        }
    }
}

/// «Café de hoy»: uno distinto cada día, con su foto.
struct CafeDeHoyVista: View {
    let nombre: String, donde: String, foto: CGImage?
    /// Si es un logo con fondo liso: su color y dónde está el dibujo. Así se ve entero en cualquier tamaño.
    var fondo: String? = nil, caja: [Double]? = nil

    /// La misma cuenta que `acomodar` en src/lib/datos.ts. `alto` y `centro` dicen qué franja del marco queda libre de letreros.
    private func cara(_ w: CGFloat, _ h: CGFloat, alto: CGFloat = 0.8, centro: CGFloat = 0.5) -> some View {
        ZStack {
            if let f = foto, let hex = fondo, let c = caja, c.count == 4, c[2] > 0, c[3] > 0 {
                let lado = min(w * 80 / c[2], h * alto * 100 / c[3], min(w, h) * 1.4)
                Papel.color(hex)
                Image(decorative: f, scale: 1).resizable().enColor().frame(width: lado, height: lado).clipShape(Rectangle().inset(by: lado * 0.018)).position(x: w / 2 - ((c[0] + c[2] / 2) / 100 - 0.5) * lado, y: h * centro - ((c[1] + c[3] / 2) / 100 - 0.5) * lado)
            } else if let f = foto { Color.white; Image(decorative: f, scale: 1).resizable().enColor().scaledToFill() } else { Papel.azul; Papel.dibujo("taza").enColor().scaledToFit().padding(min(w, h) * 0.12) }
        }.frame(width: w, height: h).clipped()
    }
    private func partes(_ t: String, _ ancho: Int, _ max: Int) -> [(offset: Int, element: String)] { Array(Papel.renglones(t, ancho, max).enumerated()) }

    var body: some View {
        GeometryReader { g in
            let w = g.size.width, h = g.size.height
            if w > h * 1.5 { medio(w, h) } else if h > 250 { grande(w, h) } else { chico(w, h) }
        }
    }
    private func chico(_ w: CGFloat, _ h: CGFloat) -> some View {
        ZStack {
            cara(w, h, alto: partes(nombre, 17, 2).count > 1 ? 0.44 : 0.5, centro: 0.47)
            Nota(t: "Café de hoy", s: h * 0.115).frame(width: w, height: h, alignment: .topLeading).offset(x: h * 0.075, y: h * 0.085)
            VStack(spacing: 0) { ForEach(partes(nombre, 17, 2), id: \.offset) { Tira(t: $0.element, s: h * 0.082) } }.frame(width: w * 0.88, height: h, alignment: .bottom).offset(y: -h * 0.085)
        }.frame(width: w, height: h).clipped()
    }
    private func medio(_ w: CGFloat, _ h: CGFloat) -> some View {
        HStack(spacing: 0) {
            cara(h, h)
            VStack(alignment: .leading, spacing: 0) {
                Nota(t: "Café de hoy", s: h * 0.115)
                Spacer(minLength: h * 0.03)
                ForEach(partes(nombre.uppercased(), 14, 2), id: \.offset) { Renglon(t: $0.element, s: h * 0.235) }
                Text(donde).font(.system(size: h * 0.075, weight: .medium)).foregroundStyle(Papel.gris).lineLimit(1).padding(.top, h * 0.015)
                Spacer(minLength: h * 0.03)
                Huecas(s: h * 0.135)
            }.padding(.vertical, h * 0.09).padding(.horizontal, h * 0.1).frame(width: w - h, height: h, alignment: .leading).background(.white)
        }.frame(width: w, height: h).clipped()
    }
    /// El grande es un collage, como el diseño «Recortes» para Instagram.
    private func grande(_ w: CGFloat, _ h: CGFloat) -> some View {
        let uno = partes(nombre, 15, 2).count == 1, f = h * (uno ? 0.57 : 0.5), y = h * (uno ? 0.555 : 0.6)
        return ZStack {
            Papel.dibujo("carton").enColor().scaledToFill().frame(width: w, height: h).clipped()
            Mar(ancho: w * 1.05).position(x: w / 2, y: h * 0.9 + w * 1.05 * 200 / 1100)
            cara(f, f, alto: 0.62, centro: 0.5).padding(h * 0.021).background { Color.white.shadow(color: .black.opacity(0.35), radius: 4, y: 3) }.rotationEffect(.degrees(-2)).position(x: w * 0.5, y: y)
            VStack(spacing: -h * 0.004) { ForEach(partes(nombre.uppercased(), 15, 2), id: \.offset) { r in Renglon(t: r.element, s: h * 0.125).padding(.horizontal, h * 0.028).padding(.vertical, h * 0.008).background { Color.white.shadow(color: .black.opacity(0.3), radius: 2, y: 1.5) }.rotationEffect(.degrees(r.offset == 0 ? -1.4 : 1)).offset(x: r.offset == 0 ? -h * 0.014 : h * 0.014) } }.frame(width: w * 0.92, height: h, alignment: .top).offset(y: h * 0.05)
            Nota(t: "Café de hoy", s: h * 0.062).position(x: w * (uno ? 0.22 : 0.25), y: h * (uno ? 0.34 : 0.42))
            Papel.dibujo("estrella").enColor().frame(width: h * 0.23, height: h * 0.23).rotationEffect(.degrees(10)).position(x: w * 0.82, y: h * 0.78)
            Tira(t: donde, s: h * 0.036).frame(maxWidth: w * 0.6).position(x: w * 0.44, y: h * 0.855)
        }.frame(width: w, height: h).clipped()
    }
}

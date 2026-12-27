import ImageIO
import SwiftUI
import WidgetKit

/// Las piezas de papel de la app, en el widget.
enum Papel {
    static let rojo = Color(red: 165 / 255, green: 15 / 255, blue: 34 / 255), azul = Color(red: 10 / 255, green: 76 / 255, blue: 1), tinta = Color(red: 11 / 255, green: 11 / 255, blue: 12 / 255), postit = Color(red: 1, green: 224 / 255, blue: 113 / 255), gris = Color(red: 0.4, green: 0.4, blue: 0.42)
    nonisolated(unsafe) static var raiz: URL? = Bundle.main.resourceURL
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
struct Tira: View { let t: String; let s: CGFloat; var body: some View { Text(t).font(.system(size: s, weight: .bold)).foregroundStyle(.white).lineLimit(1).minimumScaleFactor(0.7).padding(.horizontal, s * 0.45).padding(.vertical, s * 0.16).background(Papel.tinta) } }
struct Nota: View { let t: String; let s: CGFloat; var body: some View { Text(t).font(Papel.mano(s)).foregroundStyle(Papel.tinta).padding(.horizontal, s * 0.5).padding(.top, s * 0.22).padding(.bottom, s * 0.28).background(Papel.postit).shadow(color: .black.opacity(0.3), radius: 2, y: 1.5).rotationEffect(.degrees(-3)) } }
struct Huecas: View { let s: CGFloat; var body: some View { HStack(spacing: s * 0.1) { ForEach(0..<5, id: \.self) { i in Papel.dibujo("hueca").enColor().frame(width: s, height: s).rotationEffect(.degrees(Double((i * 7) % 5) * 5 - 10)) } } } }

/// «Registrar un café»: la taza de cartón navega en el mar de plumón.
struct RegistrarVista: View {
    var body: some View {
        GeometryReader { g in
            let w = g.size.width, h = g.size.height, largo = w > h * 1.5
            ZStack {
                Color.white
                Papel.dibujo("taza").enColor().frame(width: h * (largo ? 0.86 : 0.62), height: h * (largo ? 0.86 : 0.62)).rotationEffect(.degrees(-9)).position(x: w * (largo ? 0.78 : 0.56), y: h * (largo ? 0.47 : 0.66))
                Mar(ancho: largo ? w * 1.06 : w * 1.5).position(x: w / 2, y: h * (largo ? 0.79 : 0.86) + (largo ? w * 1.06 : w * 1.5) * 200 / 1100 - h * 0.07)
                Text("¿A CUÁL\nFUIMOS?").font(Papel.cartel(h * (largo ? 0.36 : 0.27))).lineSpacing(-h * 0.03).multilineTextAlignment(largo ? .leading : .center).foregroundStyle(Papel.rojo).fixedSize().position(x: w * (largo ? 0.29 : 0.5), y: h * (largo ? 0.38 : 0.25))
                Papel.dibujo("estrella").enColor().frame(width: h * 0.34, height: h * 0.34).rotationEffect(.degrees(10)).position(x: w * (largo ? 0.93 : 0.86), y: h * (largo ? 0.2 : 0.84))
            }
        }
    }
}

/// «Café de hoy»: uno distinto cada día, con su foto.
struct CafeDeHoyVista: View {
    let nombre: String, donde: String, foto: CGImage?

    private func cara(_ w: CGFloat, _ h: CGFloat) -> some View {
        Group { if let f = foto { Image(decorative: f, scale: 1).resizable().enColor().aspectRatio(contentMode: .fill) } else { ZStack { Papel.dibujo("carton").enColor(); Papel.dibujo("taza").enColor().aspectRatio(contentMode: .fit).padding(10) } } }.frame(width: w, height: h).clipped()
    }
    private func cartel(_ s: CGFloat, _ ancho: Int, _ max: Int) -> some View {
        VStack(alignment: .leading, spacing: -s * 0.06) { ForEach(Array(Papel.renglones(nombre.uppercased(), ancho, max).enumerated()), id: \.offset) { Text($0.element).font(Papel.cartel(s)).foregroundStyle(Papel.rojo).lineLimit(1).minimumScaleFactor(0.45) } }
    }
    var body: some View {
        GeometryReader { g in
            let w = g.size.width, h = g.size.height
            if w > h * 1.5 {
                HStack(spacing: 0) {
                    cara(h, h)
                    ZStack(alignment: .topLeading) {
                        Color.white
                        VStack(alignment: .leading, spacing: h * 0.035) {
                            Nota(t: "Café de hoy", s: h * 0.13)
                            cartel(h * 0.27, 13, 2)
                            Text(donde).font(.system(size: h * 0.078, weight: .medium)).foregroundStyle(Papel.gris).lineLimit(1)
                            Spacer(minLength: 0)
                            Huecas(s: h * 0.15)
                        }.padding(.vertical, h * 0.085).padding(.horizontal, h * 0.1)
                    }
                }
            } else if h > 250 {
                ZStack(alignment: .bottom) {
                    Color.white
                    VStack(spacing: h * 0.022) {
                        VStack(spacing: -h * 0.008) { ForEach(Array(Papel.renglones(nombre.uppercased(), 15, 2).enumerated()), id: \.offset) { Text($0.element).font(Papel.cartel(h * 0.145)).foregroundStyle(Papel.rojo).lineLimit(1).minimumScaleFactor(0.5) } }.padding(.horizontal, w * 0.05)
                        ZStack(alignment: .bottom) { cara(w, h * 0.45); Tira(t: donde, s: h * 0.034).padding(.bottom, h * 0.03) }.overlay(alignment: .topLeading) { Nota(t: "Café de hoy", s: h * 0.062).offset(x: w * 0.04, y: -h * 0.03) }
                        Huecas(s: h * 0.095)
                        Spacer(minLength: 0)
                    }.padding(.top, h * 0.045)
                    Mar(ancho: w * 1.05).frame(height: h * 0.1, alignment: .top).clipped()
                }
            } else {
                ZStack { cara(w, h); VStack(spacing: 0) { HStack { Nota(t: "Café de hoy", s: h * 0.13); Spacer(minLength: 0) }; Spacer(); VStack(spacing: 0) { ForEach(Array(Papel.renglones(nombre, 15, 3).enumerated()), id: \.offset) { Tira(t: $0.element, s: h * 0.088) } } }.padding(h * 0.07) }
            }
        }
    }
}

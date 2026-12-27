// Retrata los widgets en la Mac para verlos sin iPhone: swiftc -parse-as-library Datos.swift Vistas.swift retrato.swift && ./retrato carpeta/de/Widgets salida
import CoreText
import SwiftUI

@main struct Retrato {
    @MainActor static func main() async {
        let a = CommandLine.arguments, de = URL(fileURLWithPath: a[1]), a2 = URL(fileURLWithPath: a[2]); Papel.raiz = de
        for f in ["LeagueGothic", "CoveredByYourGrace"] { CTFontManagerRegisterFontsForURL(de.appendingPathComponent("\(f).ttf") as CFURL, .process, nil) }
        let lista = await Cafes.lista(copia: de.appendingPathComponent("cafes.json")); guard let c = Cafes.deHoy(lista) else { fatalError("sin lista") }
        print("hoy:", c.nombre)
        let chico = CGSize(width: 170, height: 170), medio = CGSize(width: 364, height: 170), grande = CGSize(width: 364, height: 382)
        var salen: [(String, CGSize, AnyView)] = [("registrar-chico", chico, AnyView(RegistrarVista())), ("registrar-medio", medio, AnyView(RegistrarVista()))]
        // El de hoy, uno sin foto y los que se pidan por nombre después de la carpeta de salida.
        var ver: [(String, Cafe?)] = [("hoy", c), ("sinfoto", nil)]
        for (i, n) in a.dropFirst(3).enumerated() { ver.append(("otro\(i)", lista.first { $0.nombre.localizedCaseInsensitiveContains(n) })) }
        for (n, q) in ver {
            var foto: CGImage?; if let q { foto = await Cafes.foto(q).flatMap { Papel.imagen($0) } }
            let v = CafeDeHoyVista(nombre: q?.nombre ?? "La Casita del Árbol Café y Pan", donde: q.map { $0.dir ?? $0.zona } ?? "Valle de Guadalupe", foto: foto, fondo: q?.fondo, caja: q?.caja)
            for (m, t) in [("chico", chico), ("medio", medio), ("grande", grande)] { salen.append(("\(n)-\(m)", t, AnyView(v))) }
        }
        for (n, t, v) in salen {
            let r = ImageRenderer(content: v.frame(width: t.width, height: t.height).clipShape(RoundedRectangle(cornerRadius: 24, style: .continuous))); r.scale = 3
            guard let i = r.cgImage, let d = CGImageDestinationCreateWithURL(a2.appendingPathComponent("\(n).png") as CFURL, "public.png" as CFString, 1, nil) else { continue }
            CGImageDestinationAddImage(d, i, nil); CGImageDestinationFinalize(d)
        }
    }
}

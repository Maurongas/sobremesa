// Retrata los widgets en la Mac para verlos sin iPhone: swiftc -parse-as-library Datos.swift Vistas.swift retrato.swift && ./retrato carpeta/de/Widgets salida
import CoreText
import SwiftUI

@main struct Retrato {
    @MainActor static func main() async {
        let a = CommandLine.arguments, de = URL(fileURLWithPath: a[1]), a2 = URL(fileURLWithPath: a[2]); Papel.raiz = de
        for f in ["LeagueGothic", "CoveredByYourGrace"] { CTFontManagerRegisterFontsForURL(de.appendingPathComponent("\(f).ttf") as CFURL, .process, nil) }
        let lista = await Cafes.lista(copia: de.appendingPathComponent("cafes.json")); guard let c = Cafes.deHoy(lista) else { fatalError("sin lista") }
        let foto = await Cafes.foto(c).flatMap { Papel.imagen($0) }; print("hoy:", c.nombre, foto == nil ? "sin foto" : "con foto")
        let chico = CGSize(width: 170, height: 170), medio = CGSize(width: 364, height: 170), grande = CGSize(width: 364, height: 382), donde = c.dir ?? c.zona
        let salen: [(String, CGSize, AnyView)] = [("registrar-chico", chico, AnyView(RegistrarVista())), ("registrar-medio", medio, AnyView(RegistrarVista()))] + [("chico", chico), ("medio", medio), ("grande", grande)].flatMap { n, t in [("hoy-\(n)", t, AnyView(CafeDeHoyVista(nombre: c.nombre, donde: donde, foto: foto))), ("hoy-\(n)-sinfoto", t, AnyView(CafeDeHoyVista(nombre: "La Casita del Árbol Café y Pan", donde: "Valle de Guadalupe", foto: nil)))] }
        for (n, t, v) in salen {
            let r = ImageRenderer(content: v.frame(width: t.width, height: t.height).clipShape(RoundedRectangle(cornerRadius: 24, style: .continuous))); r.scale = 3
            guard let i = r.cgImage, let d = CGImageDestinationCreateWithURL(a2.appendingPathComponent("\(n).png") as CFURL, "public.png" as CFString, 1, nil) else { continue }
            CGImageDestinationAddImage(d, i, nil); CGImageDestinationFinalize(d)
        }
    }
}

import SwiftUI
import WidgetKit

struct Quieto: TimelineProvider {
    struct Momento: TimelineEntry { let date: Date }
    func placeholder(in context: Context) -> Momento { Momento(date: .now) }
    func getSnapshot(in context: Context, completion: @escaping (Momento) -> Void) { completion(Momento(date: .now)) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<Momento>) -> Void) { completion(Timeline(entries: [Momento(date: .now)], policy: .never)) }
}
struct RegistrarEntrada: View {
    @Environment(\.widgetFamily) var tamano
    var body: some View {
        Group { if tamano == .accessoryCircular { ZStack { AccessoryWidgetBackground(); VStack(spacing: 0) { Image(systemName: "star.fill").font(.system(size: 20)); Text("CAFÉ").font(Papel.cartel(15)) } } } else { RegistrarVista() } }
            .containerBackground(.white, for: .widget).widgetURL(URL(string: "sobremesa://registrar")).accessibilityElement(children: .ignore).accessibilityLabel("Registrar un café")
    }
}
struct Registrar: Widget {
    var body: some WidgetConfiguration { StaticConfiguration(kind: "registrar", provider: Quieto()) { _ in RegistrarEntrada() }.configurationDisplayName("Registrar un café").description("Un toque y calificas donde estás.").supportedFamilies([.systemSmall, .systemMedium, .accessoryCircular]).contentMarginsDisabled() }
}

struct Dia: TimelineEntry { let date: Date; let nombre: String; let donde: String; let foto: Data?; var fondo: String? = nil; var caja: [Double]? = nil }
struct Diario: TimelineProvider {
    static let muestra = Dia(date: .now, nombre: "Tu café de hoy", donde: "Ensenada", foto: nil)
    func placeholder(in context: Context) -> Dia { Self.muestra }
    private func hoy() async -> Dia {
        guard let c = Cafes.deHoy(await Cafes.lista(copia: Bundle.main.url(forResource: "cafes", withExtension: "json"))) else { return Self.muestra }
        return Dia(date: .now, nombre: c.nombre, donde: c.dir ?? c.zona, foto: await Cafes.foto(c), fondo: c.fondo, caja: c.caja)
    }
    func getSnapshot(in context: Context, completion: @escaping (Dia) -> Void) { Task { completion(await hoy()) } }
    func getTimeline(in context: Context, completion: @escaping (Timeline<Dia>) -> Void) {
        Task {
            let d = await hoy(), manana = Calendar.current.nextDate(after: .now, matching: DateComponents(hour: 0, minute: 1), matchingPolicy: .nextTime)!
            completion(Timeline(entries: [d], policy: .after(d.foto == nil ? min(manana, .now.addingTimeInterval(2700)) : manana)))
        }
    }
}
struct CafeDeHoyEntrada: View {
    @Environment(\.widgetFamily) var tamano
    let d: Dia
    var body: some View {
        Group { if tamano == .accessoryRectangular { VStack(alignment: .leading, spacing: 1) { Label("Café de hoy", systemImage: "cup.and.saucer.fill").font(.caption2); Text(d.nombre.uppercased()).font(Papel.cartel(24)).lineLimit(1).minimumScaleFactor(0.6); Text(d.donde).font(.caption2).lineLimit(1) }.frame(maxWidth: .infinity, alignment: .leading) } else { CafeDeHoyVista(nombre: d.nombre, donde: d.donde, foto: d.foto.flatMap { Papel.imagen($0) }, fondo: d.fondo, caja: d.caja) } }
            .containerBackground(.white, for: .widget).widgetURL(URL(string: "sobremesa://hoy")).accessibilityElement(children: .ignore).accessibilityLabel("Café de hoy: \(d.nombre), \(d.donde)")
    }
}
struct CafeDeHoy: Widget {
    var body: some WidgetConfiguration { StaticConfiguration(kind: "hoy", provider: Diario()) { CafeDeHoyEntrada(d: $0) }.configurationDisplayName("Café de hoy").description("Uno distinto cada día, de los que hay en Ensenada.").supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryRectangular]).contentMarginsDisabled() }
}

@main struct Todos: WidgetBundle { var body: some Widget { Registrar(); CafeDeHoy() } }

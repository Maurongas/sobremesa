# Agrega los widgets al proyecto de Xcode. Lo corre la Mac de GitHub en cada compilación, así el proyecto queda como lo deja Capacitor.
require 'xcodeproj'
require 'fileutils'
FileUtils.cp('public/datos/cafes.json', 'ios/App/Widgets/cafes.json')
p = Xcodeproj::Project.open('ios/App/App.xcodeproj')
exit if p.targets.any? { |t| t.name == 'Widgets' }
app = p.targets.find { |t| t.name == 'App' }
# Lo nuestro de la app: el que pregunta a los mapas.
de_la_app = app.source_build_phase.files_references.find { |f| f.path == 'CapacitorView.swift' }.parent
app.add_file_references([de_la_app.new_file('Mapas.swift')])
w = p.new_target(:app_extension, 'Widgets', :ios, '17.0')
w.frameworks_build_phase.clear
g = p.main_group.new_group('Widgets', 'Widgets')
archivos = Dir.children('ios/App/Widgets').sort
w.add_file_references(archivos.grep(/\.swift$/).map { |f| g.new_file(f) })
w.add_resources(archivos.grep(/\.(png|ttf|json)$/).map { |f| g.new_file(f) })
de_app = app.build_configurations.first.build_settings
w.build_configurations.each do |c|
  c.build_settings.merge!('PRODUCT_BUNDLE_IDENTIFIER' => "#{de_app['PRODUCT_BUNDLE_IDENTIFIER']}.widgets", 'PRODUCT_NAME' => '$(TARGET_NAME)', 'INFOPLIST_FILE' => 'Widgets/Info.plist', 'GENERATE_INFOPLIST_FILE' => 'NO',
    'SWIFT_VERSION' => '5.0', 'MARKETING_VERSION' => de_app['MARKETING_VERSION'], 'CURRENT_PROJECT_VERSION' => de_app['CURRENT_PROJECT_VERSION'], 'TARGETED_DEVICE_FAMILY' => '1,2', 'SKIP_INSTALL' => 'YES',
    'APPLICATION_EXTENSION_API_ONLY' => 'YES', 'CODE_SIGN_STYLE' => 'Automatic', 'IPHONEOS_DEPLOYMENT_TARGET' => '17.0', 'LD_RUNPATH_SEARCH_PATHS' => ['$(inherited)', '@executable_path/Frameworks', '@executable_path/../../Frameworks'])
end
app.add_dependency(w)
f = app.new_copy_files_build_phase('Embed Foundation Extensions')
f.symbol_dst_subfolder_spec = :plug_ins
f.add_file_reference(w.product_reference).settings = { 'ATTRIBUTES' => ['RemoveHeadersOnCopy'] }
p.save
puts 'widgets listos'

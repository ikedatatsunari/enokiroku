Pod::Spec.new do |s|
  s.name           = 'ArtScan'
  s.version        = '1.0.0'
  s.summary        = 'Scan paper drawings with VisionKit document camera'
  s.description    = 'Presents VNDocumentCameraViewController to scan several drawings with automatic edge detection and perspective correction.'
  s.author         = ''
  s.homepage       = 'https://example.com'
  s.license        = { :type => 'MIT' }
  s.platforms      = { :ios => '15.1' }
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks = 'VisionKit'
  s.source_files = '**/*.{h,m,swift}'
end

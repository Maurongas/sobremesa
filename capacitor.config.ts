import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.sobremesa.app', appName: 'Sobremesa', webDir: 'dist', backgroundColor: '#ffffff',
  ios: { contentInset: 'never', scrollEnabled: false },
  plugins: { SplashScreen: { launchShowDuration: 400, launchFadeOutDuration: 200, backgroundColor: '#ffffff', showSpinner: false } },
};
export default config;

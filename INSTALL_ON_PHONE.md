# Put FitFlow on your phone

For now, the simplest way to use FitFlow from your phone without a computer is to add the **private web preview** to your Home Screen. It opens with a FitFlow icon and feels app-like, but is still a web app, **not an Android APK or a native iPhone app**.

Preview: https://fitflow-mobile-preview.patpat2298.chatgpt.site

## iPhone

1. Open the preview URL in **Safari** on your iPhone, signed into your ChatGPT account if asked.
2. Tap **Share** (the square with an up arrow).
3. Scroll to **Add to Home Screen**. Choose **Open as Web App** if Safari offers that option.
4. Tap **Add**. Use the FitFlow icon on your Home Screen.

## Android

1. Open the preview URL in **Chrome** on your Android phone, signed in if asked.
2. Open Chrome's **three-dot menu**.
3. Choose **Install app** or **Add to Home screen**, then confirm.
4. Open FitFlow from the new icon.

**Important limitations:** You need a connection to load the private site. Workouts, meals, profile choices and assistant chat are saved only in that browser/installed-web-app storage; they don't sync from another device or browser. Clearing site data or uninstalling may remove them. Features labelled as AI are currently offline demonstrations, not a Cloudflare AI integration.

## If you want the fully downloadable native version

- **Android:** We can create a signed, installable **APK** using Expo Application Services (EAS), once you've decided to use Android and have an Expo account for the build.
- **iPhone:** A separately installable app normally uses an Apple Developer account plus TestFlight or registered-device distribution. I can prepare the EAS build configuration, but account provisioning/signing requires you.

The current Expo React Native/TypeScript source is already a cross-platform project. A native build hasn't yet been started.

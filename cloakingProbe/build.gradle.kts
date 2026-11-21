plugins { alias(libs.plugins.android.application) }

android {
    namespace = "com.nemonemo.cloakingprobe"
    compileSdk { version = release(37) }
    defaultConfig {
        applicationId = "com.nemonemo.cloakingprobe"
        minSdk = 28
        // Match broadly deployed WebView behavior; no local-network runtime permission.
        targetSdk = 35
        versionCode = 1
        versionName = "1.0"
    }
    buildFeatures { buildConfig = true }
    buildTypes {
        debug { isDebuggable = true }
        release { isDebuggable = false }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_11
        targetCompatibility = JavaVersion.VERSION_11
    }
}

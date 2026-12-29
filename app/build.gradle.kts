plugins { id("com.android.application") }

android {
    namespace = "pl.tymon.okazje"
    compileSdk = 37

    defaultConfig {
        applicationId = "pl.tymon.okazje"
        minSdk = 26
        targetSdk = 37
        versionCode = 12
        versionName = "1.11"
    }

    // Staly klucz testowy: dzieki niemu nowe wersje instaluja sie na stare.
    signingConfigs {
        getByName("debug") {
            storeFile = file("debug.keystore")
            storePassword = "android"
            keyAlias = "androiddebugkey"
            keyPassword = "android"
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20250517")
}

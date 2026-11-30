plugins {
    id("com.android.application")
}

android {
    namespace = "com.the97bradley.mealiealt"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.the97bradley.mealiealt"
        minSdk = 24
        targetSdk = 34
        versionCode = 8
        versionName = "2.6.0"
    }

    buildTypes {
        getByName("debug") {
            isMinifyEnabled = false
        }
        getByName("release") {
            isMinifyEnabled = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

plugins {
    alias(libs.plugins.android.application)
}

android {
    namespace = "com.uykutube.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.uykutube.app"
        minSdk = 26
        targetSdk = 35
        versionCode = 27
        versionName = "1.19.6"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            // kişisel kullanım: kurulum için debug anahtarıyla imzala;
            // ayrıca adb run-as ile günlük dosyası çekilebilsin diye debuggable
            isDebuggable = true
            signingConfig = signingConfigs.getByName("debug")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    // aşağı çekerek yenileme göstergesi
    implementation("androidx.swiperefreshlayout:swiperefreshlayout:1.1.0")
    // ön script'i belge başlangıcı betiği olarak kaydetmek için
    // (WebViewCompat.addDocumentStartJavaScript)
    implementation("androidx.webkit:webkit:1.14.0")

    // birim testleri (JVM): ayrıştırıcılar; Android'in org.json'u testte stub
    // olduğu için gerçeği eklenir
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20240303")
}

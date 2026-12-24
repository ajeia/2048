# Keep JavascriptInterface methods
-keepclassmembers class com.ajeia.game2048.MainActivity$AndroidBridge {
    @android.webkit.JavascriptInterface <methods>;
}

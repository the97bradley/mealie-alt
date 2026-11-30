package com.the97bradley.mealiealt;

import android.app.Activity;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.MimeTypeMap;
import android.webkit.ValueCallback;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

public class MainActivity extends Activity {
    private static final String ASSET_HOST = "appassets.androidplatform.net";
    private WebView web;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#F7F6F1"));
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setLoadsImagesAutomatically(true);
        settings.setBlockNetworkImage(false);
        settings.setBlockNetworkLoads(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);
        settings.setAllowFileAccess(true);
        if (android.os.Build.VERSION.SDK_INT >= 21) {
            settings.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        }
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (uri == null || !ASSET_HOST.equals(uri.getHost())) {
                    return super.shouldInterceptRequest(view, request);
                }
                String path = uri.getPath();
                if (path == null || !path.startsWith("/assets/")) {
                    return notFound();
                }
                String asset = path.substring("/assets/".length());
                if (asset.isEmpty() || asset.contains("..")) {
                    return notFound();
                }
                try {
                    String type = mime(asset);
                    boolean binary = type.startsWith("font/") || type.startsWith("image/") || "application/octet-stream".equals(type);
                    InputStream in = getAssets().open(asset);
                    Map<String, String> headers = new HashMap<>();
                    headers.put("Content-Type", type);
                    return new WebResourceResponse(type, binary ? null : "utf-8", 200, "OK", headers, in);
                } catch (Exception e) {
                    return notFound();
                }
            }
        });
        web.loadUrl("https://" + ASSET_HOST + "/assets/index.html");
        setContentView(web);
    }

    private static String mime(String asset) {
        String ext = MimeTypeMap.getFileExtensionFromUrl(asset);
        if ("js".equals(ext)) return "text/javascript";
        if ("json".equals(ext)) return "application/json";
        if ("html".equals(ext)) return "text/html";
        if ("ttf".equals(ext)) return "font/ttf";
        if ("txt".equals(ext)) return "text/plain";
        String mapped = MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
        return mapped != null ? mapped : "application/octet-stream";
    }

    private static WebResourceResponse notFound() {
        return new WebResourceResponse(
            "text/plain", "utf-8", 404, "Not Found",
            Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript(
            "(function(){return window.WhippGoBack ? window.WhippGoBack() : false;})()",
            new ValueCallback<String>() {
                @Override
                public void onReceiveValue(String value) {
                    boolean handled = "true".equals(value) || "\"true\"".equals(value);
                    if (!handled) {
                        MainActivity.super.onBackPressed();
                    }
                }
            });
    }
}

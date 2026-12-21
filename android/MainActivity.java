package com.superjar.akhahymns;

import android.app.Activity;
import android.os.Bundle;
import android.content.Intent;
import android.net.Uri;
import android.webkit.*;
import java.io.*;
import java.util.*;

public class MainActivity extends Activity {
    private static final String HOST="appassets.androidplatform.net";
    private static final int PICK=100;
    private static final Map<String,String> FILES=new HashMap<>();
    static {
        FILES.put("index.html","text/html"); FILES.put("style.css","text/css");
        FILES.put("catalog.js","application/javascript"); FILES.put("bundled.js","application/javascript");
        FILES.put("app.js","application/javascript");
    }
    private WebView web;
    private ValueCallback<Uri[]> picker;
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        web=new WebView(this); setContentView(web);
        WebSettings s=web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false); s.setAllowContentAccess(true); s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setBlockNetworkLoads(true);
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req){
                Uri u=req.getUrl();return !"https".equals(u.getScheme())||!HOST.equals(u.getHost())||!"/index.html".equals(u.getPath());
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req){
                Uri u=req.getUrl(); String name=u.getLastPathSegment();
                if("https".equals(u.getScheme())&&HOST.equals(u.getHost())&&FILES.containsKey(name)&&("/"+name).equals(u.getPath())){
                    try{return new WebResourceResponse(FILES.get(name),"UTF-8",getAssets().open(name));}catch(IOException ignored){}
                }
                return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
            }
        });
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> cb, FileChooserParams p){
                if(picker!=null) picker.onReceiveValue(null);picker=cb;
                Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json");
                try{startActivityForResult(i,PICK);}catch(android.content.ActivityNotFoundException error){picker.onReceiveValue(null);picker=null;}return true;
            }
        });
        web.loadUrl("https://"+HOST+"/index.html");
    }
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);if(request!=PICK||picker==null)return;
        Uri uri=result==RESULT_OK&&data!=null?data.getData():null;
        picker.onReceiveValue(uri!=null&&"content".equals(uri.getScheme())?new Uri[]{uri}:null);picker=null;
    }
    @Override public void onBackPressed(){if(web!=null&&web.canGoBack())web.goBack();else super.onBackPressed();}
    @Override protected void onDestroy(){if(picker!=null){picker.onReceiveValue(null);picker=null;}if(web!=null)web.destroy();super.onDestroy();}
}

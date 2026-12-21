package com.superjar.akhahymns;

import android.app.Activity;
import android.os.Bundle;
import android.os.ParcelFileDescriptor;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.pdf.PdfRenderer;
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
        FILES.put("reader.css","text/css"); FILES.put("reader.mjs","application/javascript");
        FILES.put("songbook.mjs","application/javascript"); FILES.put("mark.svg","image/svg+xml");
    }
    private WebView web;
    private ValueCallback<Uri[]> picker;
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setStatusBarColor(Color.rgb(25,31,64));
        getWindow().setNavigationBarColor(Color.rgb(25,31,64));
        web=new WebView(this); setContentView(web);
        WebSettings s=web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false); s.setAllowContentAccess(true); s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        // The app has no INTERNET permission. The client also denies every non-local URL.
        web.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req){
                Uri u=req.getUrl();return !"https".equals(u.getScheme())||!HOST.equals(u.getHost())||!"/index.html".equals(u.getPath());
            }
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req){
                Uri u=req.getUrl(); String name=u.getLastPathSegment();
                if ("https".equals(u.getScheme()) && HOST.equals(u.getHost()) && u.getPath()!=null && u.getPath().matches("/score/[0-9]{1,3}-[0-9]{1,3}/[1-9][0-9]?[.]png")) {
                    try { return score(u.getPath()); } catch (IOException | RuntimeException ignored) {}
                }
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
    private synchronized WebResourceResponse score(String path) throws IOException {
        try { return new WebResourceResponse("image/png",null,getAssets().open(path.substring(1))); } catch (IOException ignored) { }
        String[] parts=path.split("/");
        String id=parts[2]; int index=Integer.parseInt(parts[3].split("[.]")[0])-1;
        File target=new File(getCacheDir(), "hymn-source-"+id+".pdf");
        if(!target.isFile()) {
            File temp=File.createTempFile("hymn-score-", ".part", getCacheDir());
            try {
                try(InputStream from=getAssets().open("scores/"+id+".pdf"); OutputStream to=new FileOutputStream(temp)) {
                    byte[] buffer=new byte[16384]; int n;
                    while((n=from.read(buffer))!=-1) to.write(buffer,0,n);
                }
                if(!temp.renameTo(target)) throw new IOException("score cache write failed");
            } finally { if(temp.exists()) temp.delete(); }
        }
        try (PdfRenderer renderer=new PdfRenderer(ParcelFileDescriptor.open(target, ParcelFileDescriptor.MODE_READ_ONLY))) {
            if(index<0 || index>=renderer.getPageCount()) throw new IOException("unknown spread");
            try(PdfRenderer.Page page=renderer.openPage(index)) {
                float scale=2100f/Math.max(page.getWidth(),page.getHeight());
                Bitmap image=Bitmap.createBitmap(Math.max(1,Math.round(page.getWidth()*scale)),Math.max(1,Math.round(page.getHeight()*scale)),Bitmap.Config.ARGB_8888);
                try {
                    image.eraseColor(Color.WHITE); page.render(image,null,null,PdfRenderer.Page.RENDER_MODE_FOR_DISPLAY);
                    ByteArrayOutputStream out=new ByteArrayOutputStream(); image.compress(Bitmap.CompressFormat.PNG,100,out);
                    return new WebResourceResponse("image/png",null,new ByteArrayInputStream(out.toByteArray()));
                } finally { image.recycle(); }
            }
        }
    }
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);if(request!=PICK||picker==null)return;
        Uri uri=result==RESULT_OK&&data!=null?data.getData():null;
        picker.onReceiveValue(uri!=null&&"content".equals(uri.getScheme())?new Uri[]{uri}:null);picker=null;
    }
    @Override public void onBackPressed(){if(web!=null&&web.canGoBack())web.goBack();else super.onBackPressed();}
    @Override protected void onDestroy(){if(picker!=null){picker.onReceiveValue(null);picker=null;}if(web!=null)web.destroy();super.onDestroy();}
}

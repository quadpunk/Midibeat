package se.beatblobs.app;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.DialogInterface;
import android.graphics.Color;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import android.text.InputType;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.widget.*;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.concurrent.atomic.AtomicReference;

/** Native prompts only. The WebView never receives the address, account or password.
 * A one-use URL represents one selected read-only stream and expires if unused. */
final class NasBrowser {
    private static final String PATH="/assets/www/nas/";
    private final Activity host;
    private final WebView web;
    private final Handler ui=new Handler(Looper.getMainLooper());
    private final ExecutorService io=Executors.newSingleThreadExecutor();
    private final AtomicReference<Delivery> delivery=new AtomicReference<>();
    private boolean sv,dead;
    private String lastHost="",lastDisk="";
    private AlertDialog popup;
    private Job job;
    private static final class Job {
        final NasShare share=new NasShare();
        final AtomicBoolean stopped=new AtomicBoolean();
    }
    private static final class Delivery {
        final Job job;
        final NasShare.Entry item;
        final String token=UUID.randomUUID().toString();
        final AtomicBoolean claimed=new AtomicBoolean();
        Delivery(Job j,NasShare.Entry e){job=j;item=e;}
    }
    NasBrowser(Activity a,WebView w){host=a;web=w;}
    private String t(String primary,String other){return sv?primary:other;}
    private boolean trusted(){
        String s=web.getUrl();
        return !dead&&!host.isFinishing()&&s!=null&&
            "https://appassets.androidplatform.net/assets/www/index.html".equals(s.split("[?#]",2)[0]);
    }
    @JavascriptInterface public void open(boolean swedish){
        ui.post(()->{if(trusted()&&job==null&&(popup==null||!popup.isShowing())){sv=swedish;login();}});
    }
    private AlertDialog.Builder dialog(){return new AlertDialog.Builder(host,android.R.style.Theme_Material_Dialog_Alert);}
    private int dp(int n){return Math.round(n*host.getResources().getDisplayMetrics().density);}
    private void note(String message){if(!dead)Toast.makeText(host,message,Toast.LENGTH_LONG).show();}
    private LinearLayout panel(){
        LinearLayout l=new LinearLayout(host);l.setOrientation(LinearLayout.VERTICAL);l.setPadding(dp(23),dp(10),dp(23),dp(4));return l;
    }
    private EditText input(LinearLayout parent,String label,String initial,boolean secret){
        EditText e=new EditText(parent.getContext());
        e.setHint(label);e.setTextColor(Color.WHITE);e.setHintTextColor(0xffc7cfdf);
        e.setInputType(InputType.TYPE_CLASS_TEXT|(secret?InputType.TYPE_TEXT_VARIATION_PASSWORD:InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS));
        e.setText(initial);e.setSingleLine(true);e.setSaveEnabled(false);
        e.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);
        e.setImeOptions(android.view.inputmethod.EditorInfo.IME_FLAG_NO_PERSONALIZED_LEARNING);
        parent.addView(e);return e;
    }
    private void login(){
        LinearLayout p=panel();
        TextView hint=new TextView(host);
        hint.setText(t("Ange din NAS och delning på det lokala nätet. Använd ett läskonto. Lösenordet sparas inte.",
            "Enter a local NAS and share. Use a read-only account. The password is not saved."));
        hint.setTextColor(0xffdae5ed);hint.setTextSize(15);p.addView(hint);
        EditText server=input(p,t("Server, t.ex. 192.168.1.20","Server, e.g. 192.168.1.20"),lastHost,false);
        EditText disk=input(p,t("Delad mapp, t.ex. Musik","Share, e.g. Music"),lastDisk,false);
        EditText user=input(p,t("Användare eller DOMÄN\\namn","User or DOMAIN\\name"),"",false);
        EditText pw=input(p,t("Lösenord","Password"),"",true);
        ScrollView scroll=new ScrollView(host);scroll.addView(p);
        AlertDialog form=dialog().setTitle(t("Musik från NAS · SMB","Music from NAS · SMB")).setView(scroll)
            .setNegativeButton(android.R.string.cancel,null).setPositiveButton(t("Anslut","Connect"),null).create();
        popup=form;
        if(form.getWindow()!=null)form.getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        form.setOnDismissListener(d->pw.getText().clear());
        form.show();
        form.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v->{
            String h=server.getText().toString().trim(),d=disk.getText().toString().trim(),u=user.getText().toString().trim();
            if(h.isEmpty()||d.isEmpty()||u.isEmpty()||pw.length()==0){
                note(t("Fyll i alla fyra fälten.","Fill in all four fields."));return;
            }
            final char[] chars=new char[pw.length()];pw.getText().getChars(0,pw.length(),chars,0);
            pw.getText().clear();form.dismiss();lastHost=h;lastDisk=d;
            Job j=job=new Job();progress(j,t("Ansluter…","Connecting…"));
            io.execute(()->{
                try{
                    if(j.stopped.get())return;
                    j.share.connect(h,d,u,chars);
                    readFolder(j,"");
                }catch(IllegalArgumentException ex){
                    fail(j,t("Ange en lokal server och bara delningens namn, utan sökväg.","Enter a local server and the share name without a path."));
                }catch(Exception|LinkageError ex){
                    fail(j,t("Kontrollera server, delad mapp, konto och stöd för signerad SMB 2 eller 3.","Check the server, share, account and support for signed SMB 2 or 3."));
                }finally{Arrays.fill(chars,'\0');}
            });
        });
        (lastHost.isEmpty()?server:user).requestFocus();
    }
    private void progress(Job j,String title){
        if(popup!=null)popup.dismiss();
        popup=dialog().setTitle(title).setView(new ProgressBar(host)).setNegativeButton(android.R.string.cancel,(d,k)->stop(j))
            .setOnCancelListener(d->stop(j)).show();
    }
    private void fail(Job j,String reason){
        ui.post(()->{
            if(job!=j||dead)return;
            stop(j);
            popup=dialog().setTitle(t("Kunde inte läsa från NAS","Could not read the NAS")).setMessage(reason)
                .setPositiveButton(t("Försök igen","Retry"),(d,k)->login()).setNegativeButton(android.R.string.cancel,null).show();
        });
    }
    private void stop(Job j){
        if(job!=j||!j.stopped.compareAndSet(false,true))return;
        job=null;delivery.set(null);
        if(popup!=null)popup.dismiss();popup=null;
        io.execute(j.share::close);
    }
    private void readFolder(Job j,String path){
        if(j.stopped.get())return;
        try{
            List<NasShare.Entry> entries=j.share.list(path);
            ui.post(()->{if(job==j&&!dead)folder(j,path,entries);});
        }catch(Exception|LinkageError e){
            fail(j,t("Mappen gick inte att läsa. Kontrollera nätet, läsbehörigheten och att mappen har högst 10 000 poster.",
                "Could not read the folder. Check the network, read access and the 10,000 item limit."));
        }
    }
    private void change(Job j,String path){
        if(job!=j)return;
        progress(j,t("Läser mapp…","Reading folder…"));io.execute(()->readFolder(j,path));
    }
    private void folder(Job j,String path,List<NasShare.Entry> entries){
        if(popup!=null)popup.dismiss();
        String parent=path.substring(0,Math.max(0,path.lastIndexOf('\\')));
        Runnable back=()->{if(path.isEmpty())stop(j);else change(j,parent);};
        String[] rows=new String[entries.size()];
        for(int i=0;i<rows.length;i++){
            NasShare.Entry e=entries.get(i);rows[i]=e.folder?"▸  "+e.name:"♫  "+e.name;
        }
        AlertDialog.Builder b=dialog().setTitle(lastDisk+(path.isEmpty()?"":" / "+path.replace("\\"," / ")))
            .setNegativeButton(t("Stäng","Close"),(d,k)->stop(j)).setOnCancelListener(d->back.run());
        if(!path.isEmpty())b.setNeutralButton(t("Upp en nivå","Up one level"),(d,k)->back.run());
        if(rows.length==0)b.setMessage(t("Inga ljudfiler eller undermappar.","No audio files or subfolders."));
        else b.setItems(rows,(d,i)->{
            NasShare.Entry e=entries.get(i);
            if(e.folder)change(j,e.path);
            else if(e.size<=0||e.size>NasShare.MAX_BYTES){
                note(t("Välj en ljudfil på högst 192 MiB.","Choose an audio file up to 192 MiB."));folder(j,path,entries);
            }else{
                popup=dialog().setTitle(e.name)
                    .setMessage(t("Spela en gång utan att spara ljudet, eller lägg till låten för att behålla analys och egna noter.",
                        "Play once without saving audio, or add the song to keep analysis and custom notes."))
                    .setPositiveButton(t("Spela en gång","Play once"),(a,k)->offer(j,e,false))
                    .setNeutralButton(t("Lägg till","Add to library"),(a,k)->offer(j,e,true))
                    .setNegativeButton(android.R.string.cancel,(a,k)->folder(j,path,entries))
                    .setOnCancelListener(a->folder(j,path,entries)).show();
            }
        });
        popup=b.show();
    }
    private void offer(Job j,NasShare.Entry item,boolean save){
        if(!trusted()||job!=j){stop(j);return;}
        popup=null;
        Delivery d=new Delivery(j,item);delivery.set(d);
        String call="window.__bbNasFile&&window.__bbNasFile("+JSONObject.quote(d.token)+","+JSONObject.quote(item.name)+","+item.size+","+save+")";
        web.evaluateJavascript(call,null);
        ui.postDelayed(()->{if(delivery.get()==d&&!d.claimed.get())stop(j);},30000);
    }
    @JavascriptInterface public void finish(String token){
        ui.post(()->{Delivery d=delivery.get();if(d!=null&&d.token.equals(token))stop(d.job);});
    }
    WebResourceResponse answer(Uri u){
        String path=u.getPath();
        if(!"https".equals(u.getScheme())||!"appassets.androidplatform.net".equals(u.getAuthority())||path==null||!path.startsWith(PATH))return null;
        Delivery d=delivery.get();
        if(d!=null&&path.equals(PATH+d.token)&&d.claimed.compareAndSet(false,true)){
            try{
                InputStream stream=new FilterInputStream(d.job.share.read(d.item)){
                    @Override public void close() throws IOException {
                        try{super.close();}finally{finish(d.token);}
                    }
                };
                WebResourceResponse r=new WebResourceResponse("application/octet-stream",null,stream);
                java.util.Map<String,String> headers=new java.util.HashMap<>();
                headers.put("Cache-Control","no-store");headers.put("Content-Length",Long.toString(d.item.size));
                r.setResponseHeaders(headers);
                return r;
            }catch(Exception|LinkageError e){finish(d.token);}
        }
        return new WebResourceResponse("text/plain","utf-8",404,"Unavailable",null,new ByteArrayInputStream(new byte[0]));
    }
    void close(){
        dead=true;if(job!=null)stop(job);
        if(popup!=null)popup.dismiss();
        ui.removeCallbacksAndMessages(null);io.shutdown();
    }
}

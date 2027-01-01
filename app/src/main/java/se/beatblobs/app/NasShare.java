package se.beatblobs.app;

import com.hierynomus.msdtyp.AccessMask;
import com.hierynomus.msfscc.fileinformation.FileIdBothDirectoryInformation;
import com.hierynomus.mssmb2.SMB2CreateDisposition;
import com.hierynomus.mssmb2.SMB2ShareAccess;
import com.hierynomus.smbj.SMBClient;
import com.hierynomus.smbj.SmbConfig;
import com.hierynomus.smbj.auth.AuthenticationContext;
import com.hierynomus.smbj.connection.Connection;
import com.hierynomus.smbj.session.Session;
import com.hierynomus.smbj.share.Directory;
import com.hierynomus.smbj.share.DiskShare;
import com.hierynomus.smbj.share.File;

import java.io.Closeable;
import java.io.FilterInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.InetAddress;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.EnumSet;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;

/** One authenticated, read-only browser. No discovery, guest session or persistent credential store. */
final class NasShare implements Closeable {
    static final long MAX_BYTES = 192L * 1024 * 1024;
    private static final int MAX_ROWS = 10000;
    private SMBClient client;
    private DiskShare share;
    private final AtomicBoolean closed = new AtomicBoolean();
    static final class Entry {
        final String name, path;
        final boolean folder;
        final long size;
        private Entry(String parent, String name, boolean folder, long size) {
            this.name = name;
            this.path = parent.isEmpty() ? name : parent + "\\" + name;
            this.folder = folder;
            this.size = size;
        }
    }
    static boolean part(String s) {
        if (s == null || s.isEmpty() || s.length() > 255 || s.equals(".") || s.equals("..")) return false;
        for (int i=0;i<s.length();i++) {
            char c=s.charAt(i);
            if (c<32 || "\\/:*?\"<>|".indexOf(c)>=0) return false;
        }
        return true;
    }
    static boolean sound(String name) {
        int p = name.lastIndexOf('.');
        if (p<=0) return false;
        switch (name.substring(p+1).toLowerCase(Locale.ROOT)) {
            case "mp3": case "flac": case "wav": case "m4a": case "ogg": case "opus": return true;
            default: return false;
        }
    }
    static boolean local(InetAddress addr) {
        byte[] bytes=addr.getAddress();
        return !addr.isAnyLocalAddress() && !addr.isLoopbackAddress() && !addr.isMulticastAddress()
            && (addr.isSiteLocalAddress() || bytes.length==16 && (bytes[0]&254)==252);
    }
    void connect(String host,String disk,String account,char[] password) throws IOException {
        try {
            if (!part(disk) || host.isEmpty() || host.length()>253 || !host.matches("[A-Za-z0-9._:-]+")
                || account.isEmpty() || password.length==0) throw new IllegalArgumentException();
            InetAddress address=InetAddress.getByName(host);
            if (!local(address)) throw new IllegalArgumentException();
            attach(address,445,disk,account,password);
        } finally { Arrays.fill(password,'\0'); }
    }
    private void attach(InetAddress address,int port,String disk,String account,char[] password) throws IOException {
        int i=account.indexOf('\\');
        String domain=i<0?"":account.substring(0,i),user=account.substring(i+1);
        if(user.isEmpty() || user.indexOf('\\')>=0) throw new IllegalArgumentException();
        SmbConfig config=SmbConfig.builder().withSigningRequired(true).withDfsEnabled(false)
            .withDirectoryLeasingEnabled(false).withReadBufferSize(256*1024)
            .withTimeout(20,TimeUnit.SECONDS).withSoTimeout(120,TimeUnit.SECONDS).build();
        client=new SMBClient(config);
        Connection conn=client.connect(address.getHostAddress(),port);
        AuthenticationContext auth=new AuthenticationContext(user,password,domain);
        Session session;
        try { session=conn.authenticate(auth); }
        finally { Arrays.fill(auth.getPassword(),'\0'); }
        if (session.isAnonymous() || session.isGuest()) throw new IOException("Account required");
        share=(DiskShare)session.connectShare(disk);
    }
    List<Entry> list(String path) throws IOException {
        if (closed.get() || share==null) throw new IOException("Closed");
        if(!path.isEmpty())for(String s:path.split("\\\\",-1))if(!part(s))throw new IllegalArgumentException();
        List<Entry> entries=new ArrayList<>();
        try(Directory dir=share.openDirectory(path,EnumSet.of(AccessMask.FILE_LIST_DIRECTORY,AccessMask.FILE_READ_ATTRIBUTES),
                null,SMB2ShareAccess.ALL,SMB2CreateDisposition.FILE_OPEN,null)) {
            for(FileIdBothDirectoryInformation x:dir) {
                if(Thread.currentThread().isInterrupted())throw new IOException("Cancelled");
                String name=x.getFileName();long attr=x.getFileAttributes();
                boolean folder=(attr&16)!=0;
                if(!part(name)||name.startsWith(".")||(attr&0x406)!=0||(!folder&&!sound(name)))continue;
                if(entries.size()>=MAX_ROWS)throw new IOException("Folder too large");
                entries.add(new Entry(path,name,folder,x.getEndOfFile()));
            }
        }
        entries.sort((a,b)->a.folder==b.folder?a.name.compareToIgnoreCase(b.name):a.folder?-1:1);
        return entries;
    }
    InputStream read(Entry item) throws IOException {
        if (closed.get() || item.folder || item.size<1 || item.size>MAX_BYTES) throw new IOException("Invalid track");
        final File file=share.openFile(item.path,EnumSet.of(AccessMask.FILE_READ_DATA,AccessMask.FILE_READ_ATTRIBUTES),
                null,EnumSet.of(SMB2ShareAccess.FILE_SHARE_READ),SMB2CreateDisposition.FILE_OPEN,null);
        try {
            if (file.getFileInformation().getStandardInformation().getEndOfFile()!=item.size)
                throw new IOException("Size changed");
            return new FilterInputStream(file.getInputStream()) {
                private long remaining=item.size;
                private final AtomicBoolean done=new AtomicBoolean();
                @Override public int read(byte[] b,int off,int len) throws IOException {
                    if(len==0)return 0;
                    if(remaining==0)return -1;
                    int n=super.read(b,off,(int)Math.min(remaining,len));
                    if(n<0)throw new IOException("Incomplete read");
                    remaining-=n;return n;
                }
                @Override public int read() throws IOException {
                    byte[] b=new byte[1];return read(b,0,1)<0?-1:b[0]&255;
                }
                @Override public void close() throws IOException {
                    if(done.compareAndSet(false,true))try{super.close();}finally{file.close();}
                }
            };
        }catch(IOException|RuntimeException e){file.close();throw e;}
    }
    @Override public void close() {
        if(closed.compareAndSet(false,true)&&client!=null)try{client.close();}catch(RuntimeException ignored){}
    }
}

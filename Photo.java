package jp.haiscan.mobile;
import android.os.*;
import android.content.*;
import android.net.Uri;
import android.database.*;
import java.io.*;
public class Photo extends ContentProvider {
 public boolean onCreate(){return true;}
 File file(){return new File(getContext().getCacheDir(),"hand.jpg");}
 public String getType(Uri u){return "image/jpeg";}
 public ParcelFileDescriptor openFile(Uri u,String m)throws FileNotFoundException{
  return ParcelFileDescriptor.open(file(),ParcelFileDescriptor.parseMode(m));
 }
 public Cursor query(Uri u,String[] p,String s,String[] a,String sort){
  MatrixCursor c=new MatrixCursor(new String[]{"_display_name","_size"});
  c.addRow(new Object[]{"hand.jpg",file().length()});return c;
 }
 public Uri insert(Uri u,ContentValues v){return null;}
 public int update(Uri u,ContentValues v,String s,String[] a){return 0;}
 public int delete(Uri u,String s,String[] a){return 0;}
}

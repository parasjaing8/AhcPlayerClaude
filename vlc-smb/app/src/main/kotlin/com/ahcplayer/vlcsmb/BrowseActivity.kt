package com.ahcplayer.vlcsmb

import android.content.Intent
import android.os.Bundle
import android.view.LayoutInflater
import android.view.View
import android.view.ViewGroup
import android.widget.ProgressBar
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView
import org.videolan.libvlc.LibVLC
import org.videolan.libvlc.Media
import org.videolan.libvlc.interfaces.IMedia
import org.videolan.libvlc.util.MediaBrowser

class BrowseActivity : AppCompatActivity(), MediaBrowser.EventListener {

    private lateinit var libVLC: LibVLC
    private lateinit var mediaBrowser: MediaBrowser
    private lateinit var recyclerView: RecyclerView
    private lateinit var progressBar: ProgressBar
    private lateinit var tvEmpty: TextView
    private lateinit var tvPath: TextView

    private val items = mutableListOf<BrowseItem>()
    private lateinit var adapter: BrowseAdapter

    private lateinit var host: String
    private lateinit var share: String
    private lateinit var port: String
    private lateinit var username: String
    private lateinit var password: String
    private lateinit var currentPath: String

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_browse)

        host = intent.getStringExtra("smb_host") ?: ""
        share = intent.getStringExtra("smb_share") ?: ""
        port = intent.getStringExtra("smb_port") ?: "445"
        username = intent.getStringExtra("smb_username") ?: ""
        password = intent.getStringExtra("smb_password") ?: ""
        currentPath = intent.getStringExtra("smb_path") ?: ""

        recyclerView = findViewById(R.id.recyclerView)
        progressBar = findViewById(R.id.progressBar)
        tvEmpty = findViewById(R.id.tvEmpty)
        tvPath = findViewById(R.id.tvPath)

        tvPath.text = currentPath.ifEmpty { "/$share" }

        adapter = BrowseAdapter(items) { item ->
            if (item.isDirectory) {
                Intent(this, BrowseActivity::class.java).also {
                    it.putExtra("smb_host", host)
                    it.putExtra("smb_share", share)
                    it.putExtra("smb_port", port)
                    it.putExtra("smb_username", username)
                    it.putExtra("smb_password", password)
                    it.putExtra("smb_path", item.path)
                    startActivity(it)
                }
            } else {
                Intent(this, PlayerActivity::class.java).also {
                    it.putExtra("uri", item.uri)
                    it.putExtra("title", item.name)
                    startActivity(it)
                }
            }
        }

        recyclerView.layoutManager = LinearLayoutManager(this)
        recyclerView.adapter = adapter

        libVLC = LibVLC(this, arrayListOf("--no-audio-time-stretch"))
        mediaBrowser = MediaBrowser(libVLC, this)

        browse()
    }

    private fun browse() {
        progressBar.visibility = View.VISIBLE
        tvEmpty.visibility = View.GONE
        items.clear()
        adapter.notifyDataSetChanged()

        val creds = if (username.isNotEmpty()) "$username:$password@" else ""
        val subPath = if (currentPath.isEmpty()) "" else currentPath.removePrefix("/$share")
        val smbUrl = "smb://$creds$host/$share$subPath"
        mediaBrowser.browse(android.net.Uri.parse(smbUrl), 0)
    }

    override fun onMediaAdded(index: Int, media: IMedia) {
        val uri = media.uri.toString()
        val name = media.uri.lastPathSegment ?: uri
        val isDir = media.type == IMedia.Type.Directory
        val subPath = media.uri.path?.removePrefix("/$share") ?: ""
        val path = "/$share$subPath"
        items.add(BrowseItem(name = name, path = path, uri = uri, isDirectory = isDir))
        media.release()
    }

    override fun onMediaRemoved(index: Int, media: IMedia) {
        media.release()
    }

    override fun onBrowseEnd() {
        runOnUiThread {
            progressBar.visibility = View.GONE
            items.sortWith(compareBy({ !it.isDirectory }, { it.name.lowercase() }))
            adapter.notifyDataSetChanged()
            if (items.isEmpty()) tvEmpty.visibility = View.VISIBLE
        }
    }

    override fun onDestroy() {
        super.onDestroy()
        mediaBrowser.release()
        libVLC.release()
    }
}

data class BrowseItem(val name: String, val path: String, val uri: String, val isDirectory: Boolean)

class BrowseAdapter(
    private val items: List<BrowseItem>,
    private val onClick: (BrowseItem) -> Unit
) : RecyclerView.Adapter<BrowseAdapter.VH>() {

    inner class VH(view: View) : RecyclerView.ViewHolder(view) {
        val tvName: TextView = view.findViewById(R.id.tvName)
        val tvType: TextView = view.findViewById(R.id.tvType)
    }

    override fun onCreateViewHolder(parent: ViewGroup, viewType: Int): VH {
        val v = LayoutInflater.from(parent.context).inflate(R.layout.item_browse, parent, false)
        return VH(v)
    }

    override fun onBindViewHolder(holder: VH, position: Int) {
        val item = items[position]
        holder.tvName.text = item.name
        holder.tvType.text = if (item.isDirectory) "Folder" else "File"
        holder.itemView.setOnClickListener { onClick(item) }
    }

    override fun getItemCount() = items.size
}

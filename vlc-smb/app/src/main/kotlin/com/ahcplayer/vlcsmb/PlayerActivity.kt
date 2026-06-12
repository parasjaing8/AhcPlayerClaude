package com.ahcplayer.vlcsmb

import android.os.Bundle
import android.view.SurfaceHolder
import android.view.SurfaceView
import android.view.View
import android.widget.ImageButton
import android.widget.ProgressBar
import android.widget.SeekBar
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import org.videolan.libvlc.LibVLC
import org.videolan.libvlc.Media
import org.videolan.libvlc.MediaPlayer

class PlayerActivity : AppCompatActivity(), SurfaceHolder.Callback {

    private lateinit var libVLC: LibVLC
    private lateinit var mediaPlayer: MediaPlayer
    private lateinit var surfaceView: SurfaceView
    private lateinit var progressBar: ProgressBar
    private lateinit var tvTitle: TextView
    private lateinit var tvTime: TextView
    private lateinit var tvDuration: TextView
    private lateinit var seekBar: SeekBar
    private lateinit var btnPlayPause: ImageButton
    private lateinit var btnBack: ImageButton
    private lateinit var controls: View

    private val hideRunnable = Runnable { controls.visibility = View.GONE }

    private val updateRunnable = object : Runnable {
        override fun run() {
            val time = mediaPlayer.time
            val length = mediaPlayer.length
            runOnUiThread {
                tvTime.text = formatTime(time)
                tvDuration.text = formatTime(length)
                if (length > 0) seekBar.progress = ((time.toDouble() / length) * 100).toInt()
            }
            if (mediaPlayer.isPlaying) controls.handler?.postDelayed(this, 500)
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_player)

        val uri = intent.getStringExtra("uri") ?: return finish()
        val title = intent.getStringExtra("title") ?: ""

        surfaceView = findViewById(R.id.surfaceView)
        progressBar = findViewById(R.id.progressBar)
        tvTitle = findViewById(R.id.tvTitle)
        tvTime = findViewById(R.id.tvTime)
        tvDuration = findViewById(R.id.tvDuration)
        seekBar = findViewById(R.id.seekBar)
        btnPlayPause = findViewById(R.id.btnPlayPause)
        btnBack = findViewById(R.id.btnBack)
        controls = findViewById(R.id.controls)

        tvTitle.text = title
        surfaceView.holder.addCallback(this)

        libVLC = LibVLC(this, arrayListOf(
            "--network-caching=3000",
            "--no-audio-time-stretch"
        ))
        mediaPlayer = MediaPlayer(libVLC)

        mediaPlayer.setEventListener { event ->
            when (event.type) {
                MediaPlayer.Event.Buffering -> runOnUiThread {
                    progressBar.visibility = if (event.getBuffering() < 100f) View.VISIBLE else View.GONE
                }
                MediaPlayer.Event.Playing -> runOnUiThread {
                    progressBar.visibility = View.GONE
                    btnPlayPause.setImageResource(android.R.drawable.ic_media_pause)
                    controls.handler?.removeCallbacks(updateRunnable)
                    controls.handler?.post(updateRunnable)
                }
                MediaPlayer.Event.Paused -> runOnUiThread {
                    btnPlayPause.setImageResource(android.R.drawable.ic_media_play)
                }
                MediaPlayer.Event.EndReached -> runOnUiThread { finish() }
            }
        }

        val media = Media(libVLC, android.net.Uri.parse(uri))
        media.setHWDecoderEnabled(true, false)
        media.addOption(":network-caching=3000")
        mediaPlayer.media = media
        media.release()

        btnPlayPause.setOnClickListener {
            if (mediaPlayer.isPlaying) mediaPlayer.pause() else mediaPlayer.play()
            showControls()
        }

        btnBack.setOnClickListener { finish() }
        surfaceView.setOnClickListener { showControls() }

        seekBar.setOnSeekBarChangeListener(object : SeekBar.OnSeekBarChangeListener {
            override fun onProgressChanged(sb: SeekBar, progress: Int, fromUser: Boolean) {
                if (fromUser) mediaPlayer.setPosition(progress / 100f)
            }
            override fun onStartTrackingTouch(sb: SeekBar) {}
            override fun onStopTrackingTouch(sb: SeekBar) {}
        })
    }

    override fun surfaceCreated(holder: SurfaceHolder) {
        val vout = mediaPlayer.vlcVout
        vout.setVideoSurface(holder.surface, holder)
        vout.attachViews()
        mediaPlayer.play()
    }

    override fun surfaceChanged(holder: SurfaceHolder, format: Int, width: Int, height: Int) {
        mediaPlayer.vlcVout.setWindowSize(width, height)
    }

    override fun surfaceDestroyed(holder: SurfaceHolder) {
        mediaPlayer.vlcVout.detachViews()
    }

    private fun showControls() {
        controls.visibility = View.VISIBLE
        controls.handler?.removeCallbacks(hideRunnable)
        controls.handler?.postDelayed(hideRunnable, 4000)
    }

    private fun formatTime(ms: Long): String {
        if (ms <= 0) return "00:00"
        val s = ms / 1000
        val h = s / 3600
        val m = (s % 3600) / 60
        val sec = s % 60
        return if (h > 0) "%d:%02d:%02d".format(h, m, sec) else "%02d:%02d".format(m, sec)
    }

    override fun onDestroy() {
        super.onDestroy()
        mediaPlayer.release()
        libVLC.release()
    }
}

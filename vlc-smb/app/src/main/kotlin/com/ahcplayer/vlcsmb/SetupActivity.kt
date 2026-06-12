package com.ahcplayer.vlcsmb

import android.content.Intent
import android.content.SharedPreferences
import android.os.Bundle
import android.widget.Button
import android.widget.EditText
import androidx.appcompat.app.AppCompatActivity

class SetupActivity : AppCompatActivity() {

    private lateinit var prefs: SharedPreferences

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_setup)

        prefs = getSharedPreferences("smb_config", MODE_PRIVATE)

        val etHost = findViewById<EditText>(R.id.etHost)
        val etShare = findViewById<EditText>(R.id.etShare)
        val etPort = findViewById<EditText>(R.id.etPort)
        val etUsername = findViewById<EditText>(R.id.etUsername)
        val etPassword = findViewById<EditText>(R.id.etPassword)
        val btnConnect = findViewById<Button>(R.id.btnConnect)

        etHost.setText(prefs.getString("host", ""))
        etShare.setText(prefs.getString("share", ""))
        etPort.setText(prefs.getString("port", "445"))
        etUsername.setText(prefs.getString("username", ""))
        etPassword.setText(prefs.getString("password", ""))

        btnConnect.setOnClickListener {
            val host = etHost.text.toString().trim()
            val share = etShare.text.toString().trim()
            val port = etPort.text.toString().trim().ifEmpty { "445" }
            val username = etUsername.text.toString().trim()
            val password = etPassword.text.toString().trim()

            if (host.isEmpty() || share.isEmpty()) {
                etHost.error = if (host.isEmpty()) "Required" else null
                etShare.error = if (share.isEmpty()) "Required" else null
                return@setOnClickListener
            }

            prefs.edit()
                .putString("host", host)
                .putString("share", share)
                .putString("port", port)
                .putString("username", username)
                .putString("password", password)
                .apply()

            val intent = Intent(this, BrowseActivity::class.java)
            intent.putExtra("smb_host", host)
            intent.putExtra("smb_share", share)
            intent.putExtra("smb_port", port)
            intent.putExtra("smb_username", username)
            intent.putExtra("smb_password", password)
            intent.putExtra("smb_path", "/$share")
            startActivity(intent)
        }
    }
}

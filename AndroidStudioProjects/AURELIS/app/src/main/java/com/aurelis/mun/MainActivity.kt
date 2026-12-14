
package com.aurelis.mun

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

private val Navy = Color(0xFF101F35)
private val Gold = Color(0xFFC5A66A)
private val Ivory = Color(0xFFF5F0E5)
private val Muted = Color(0xFF9BA8B8)
private val CardDark = Color(0xFF1B2C44)

data class AurelisSession(
    val accessToken: String,
    val email: String,
    val userId: String
)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            AurelisApp()
        }
    }
}

private suspend fun signInWithSupabase(
    email: String,
    password: String
): AurelisSession = withContext(Dispatchers.IO) {

    val url = URL(
        "${SupabaseConfig.URL}/auth/v1/token?grant_type=password"
    )

    val connection = url.openConnection() as HttpURLConnection

    try {
        connection.requestMethod = "POST"
        connection.connectTimeout = 15000
        connection.readTimeout = 15000
        connection.doOutput = true

        connection.setRequestProperty(
            "apikey",
            SupabaseConfig.PUBLISHABLE_KEY
        )
        connection.setRequestProperty(
            "Content-Type",
            "application/json"
        )

        val body = JSONObject()
            .put("email", email)
            .put("password", password)
            .toString()

        connection.outputStream.use {
            it.write(body.toByteArray(Charsets.UTF_8))
        }

        val status = connection.responseCode

        val responseText = (
                if (status in 200..299) {
                    connection.inputStream
                } else {
                    connection.errorStream
                }
                )?.bufferedReader()?.use { it.readText() } ?: ""

        val json = JSONObject(responseText)

        if (status !in 200..299) {
            val message = json.optString(
                "msg",
                json.optString(
                    "message",
                    json.optString(
                        "error_description",
                        "Sign-in failed. Check your credentials."
                    )
                )
            )
            throw Exception(message)
        }

        val user = json.getJSONObject("user")

        AurelisSession(
            accessToken = json.getString("access_token"),
            email = user.optString("email", email),
            userId = user.getString("id")
        )
    } finally {
        connection.disconnect()
    }
}

@Composable
fun AurelisApp() {
    var session by remember {
        mutableStateOf<AurelisSession?>(null)
    }

    MaterialTheme {
        if (session == null) {
            LoginScreen(
                onLogin = { email, password ->
                    signInWithSupabase(email, password)
                },
                onSuccess = { session = it }
            )
        } else {
            MainDashboard(
                session = session!!,
                onLogout = { session = null }
            )
        }
    }
}

@Composable
fun LoginScreen(
    onLogin: suspend (String, String) -> AurelisSession,
    onSuccess: (AurelisSession) -> Unit
) {
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var loading by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf("") }

    val scope = rememberCoroutineScope()

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(Navy)
            .padding(horizontal = 27.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        Spacer(Modifier.weight(0.5f))

        Text(
            "A U R E L I S",
            color = Gold,
            fontSize = 34.sp,
            letterSpacing = 5.sp
        )

        Spacer(Modifier.height(8.dp))

        Text(
            "MODEL UNITED NATIONS",
            color = Ivory,
            fontSize = 12.sp,
            letterSpacing = 3.sp
        )

        Text(
            "2027",
            color = Gold,
            fontSize = 13.sp,
            letterSpacing = 5.sp
        )

        Spacer(Modifier.height(48.dp))

        Text(
            "Welcome, Delegate",
            color = Ivory,
            fontSize = 27.sp,
            fontWeight = FontWeight.Medium
        )

        Spacer(Modifier.height(8.dp))

        Text(
            "Your conference journey begins here.",
            color = Muted,
            fontSize = 14.sp
        )

        Spacer(Modifier.height(30.dp))

        OutlinedTextField(
            value = email,
            onValueChange = { email = it },
            modifier = Modifier.fillMaxWidth(),
            label = { Text("Email address") },
            singleLine = true,
            keyboardOptions = KeyboardOptions(
                keyboardType = KeyboardType.Email
            ),
            shape = RoundedCornerShape(12.dp),
            colors = fieldColors()
        )

        Spacer(Modifier.height(15.dp))

        OutlinedTextField(
            value = password,
            onValueChange = { password = it },
            modifier = Modifier.fillMaxWidth(),
            label = { Text("Password") },
            singleLine = true,
            visualTransformation = PasswordVisualTransformation(),
            shape = RoundedCornerShape(12.dp),
            colors = fieldColors()
        )

        Spacer(Modifier.height(18.dp))

        if (error.isNotBlank()) {
            Text(
                error,
                color = Color(0xFFFF9A9A),
                fontSize = 12.sp,
                textAlign = TextAlign.Center
            )
            Spacer(Modifier.height(12.dp))
        }

        Button(
            onClick = {
                if (email.isBlank() || password.isBlank()) {
                    error = "Enter your email and password."
                } else {
                    loading = true
                    error = ""

                    scope.launch {
                        try {
                            val result = onLogin(
                                email.trim(),
                                password
                            )
                            onSuccess(result)
                        } catch (e: Exception) {
                            error = e.message ?: "Unable to sign in."
                        } finally {
                            loading = false
                        }
                    }
                }
            },
            enabled = !loading,
            modifier = Modifier
                .fillMaxWidth()
                .height(54.dp),
            shape = RoundedCornerShape(12.dp),
            colors = ButtonDefaults.buttonColors(
                containerColor = Gold,
                contentColor = Navy
            )
        ) {
            if (loading) {
                CircularProgressIndicator(
                    modifier = Modifier.size(22.dp),
                    color = Navy,
                    strokeWidth = 2.dp
                )
            } else {
                Text(
                    "SIGN IN",
                    fontWeight = FontWeight.Bold,
                    letterSpacing = 2.sp
                )
            }
        }

        Spacer(Modifier.weight(0.7f))

        Text(
            "ACCESS FOR REGISTERED DELEGATES",
            color = Muted,
            fontSize = 10.sp,
            letterSpacing = 1.5.sp
        )

        Spacer(Modifier.height(25.dp))
    }
}

@Composable
fun fieldColors() = OutlinedTextFieldDefaults.colors(
    focusedTextColor = Ivory,
    unfocusedTextColor = Ivory,
    focusedBorderColor = Gold,
    unfocusedBorderColor = Muted,
    focusedLabelColor = Gold,
    unfocusedLabelColor = Muted,
    cursorColor = Gold
)

@Composable
fun MainDashboard(
    session: AurelisSession,
    onLogout: () -> Unit
) {
    var selectedTab by remember { mutableStateOf("Home") }

    val tabs = listOf(
        "Home",
        "Committee",
        "Tracker",
        "Updates",
        "Profile"
    )

    Scaffold(
        containerColor = Navy,
        bottomBar = {
            NavigationBar(
                containerColor = CardDark
            ) {
                tabs.forEach { tab ->
                    NavigationBarItem(
                        selected = selectedTab == tab,
                        onClick = { selectedTab = tab },
                        icon = {
                            Text(
                                when (tab) {
                                    "Home" -> "⌂"
                                    "Committee" -> "◎"
                                    "Tracker" -> "◷"
                                    "Updates" -> "▤"
                                    else -> "●"
                                },
                                fontSize = 19.sp
                            )
                        },
                        label = {
                            Text(tab, fontSize = 10.sp)
                        },
                        colors = NavigationBarItemDefaults.colors(
                            selectedIconColor = Gold,
                            selectedTextColor = Gold,
                            unselectedIconColor = Muted,
                            unselectedTextColor = Muted,
                            indicatorColor = Navy
                        )
                    )
                }
            }
        }
    ) { padding ->

        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(padding)
                .background(Navy)
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 21.dp, vertical = 17.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text(
                        "AURELIS",
                        color = Gold,
                        fontSize = 19.sp,
                        letterSpacing = 3.sp
                    )
                    Text(
                        "MUN 2027",
                        color = Muted,
                        fontSize = 10.sp
                    )
                }

                Text(
                    "LOG OUT",
                    color = Gold,
                    fontSize = 11.sp,
                    modifier = Modifier.clickable {
                        onLogout()
                    }
                )
            }

            when (selectedTab) {
                "Home" -> HomeScreen(session)
                "Committee" -> CommitteeScreen()
                "Tracker" -> TrackerScreen()
                "Updates" -> UpdatesScreen()
                "Profile" -> ProfileScreen(session)
            }
        }
    }
}

@Composable
fun ScreenContent(
    title: String,
    subtitle: String = "",
    content: @Composable ColumnScope.() -> Unit
) {
    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 20.dp),
        contentPadding = PaddingValues(bottom = 24.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        item {
            Text(
                title,
                color = Ivory,
                fontSize = 27.sp,
                fontWeight = FontWeight.Medium
            )

            if (subtitle.isNotBlank()) {
                Spacer(Modifier.height(5.dp))
                Text(
                    subtitle,
                    color = Muted,
                    fontSize = 13.sp
                )
            }
        }

        item {
            Column(
                modifier = Modifier.fillMaxWidth(),
                verticalArrangement = Arrangement.spacedBy(14.dp),
                content = content
            )
        }
    }
}

@Composable
fun InfoCard(
    title: String,
    description: String
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .background(
                CardDark,
                RoundedCornerShape(15.dp)
            )
            .padding(18.dp)
    ) {
        Text(
            title,
            color = Gold,
            fontSize = 15.sp,
            fontWeight = FontWeight.SemiBold
        )

        Spacer(Modifier.height(8.dp))

        Text(
            description,
            color = Ivory,
            fontSize = 14.sp,
            lineHeight = 21.sp
        )
    }
}

@Composable
fun HomeScreen(session: AurelisSession) {
    ScreenContent(
        "Delegate Dashboard",
        "Welcome back to your conference portal."
    ) {
        InfoCard(
            "YOUR ACCOUNT",
            session.email
        )

        InfoCard(
            "YOUR CONFERENCE",
            "AURELIS Model United Nations 2027"
        )

        InfoCard(
            "YOUR COMMITTEE",
            "Your assigned committee information will appear here when connected to your delegate record."
        )

        InfoCard(
            "CONFERENCE PROGRESS",
            "Your registration, payment and preparation status will appear here once the tracker data is connected."
        )

        InfoCard(
            "SECRETARIAT UPDATES",
            "Check the Updates section for conference announcements and resources."
        )
    }
}

@Composable
fun CommitteeScreen() {
    ScreenContent(
        "Your Committee",
        "Committee information and preparation."
    ) {
        InfoCard(
            "COMMITTEE ASSIGNMENT",
            "Your assigned committee will be displayed here."
        )

        InfoCard(
            "AGENDA",
            "The official committee agenda will be published by the Secretariat."
        )

        InfoCard(
            "BACKGROUND GUIDE",
            "Your committee background guide will be available in the resource library."
        )

        InfoCard(
            "SESSION INFORMATION",
            "Session schedules and venue details will appear here."
        )
    }
}

@Composable
fun TrackerScreen() {
    ScreenContent(
        "Delegate Tracker",
        "Follow your conference preparation."
    ) {
        InfoCard(
            "REGISTRATION",
            "Your registration status will appear here."
        )

        InfoCard(
            "PAYMENT",
            "Your payment verification status will appear here."
        )

        InfoCard(
            "DOCUMENTS",
            "Track your required document submissions."
        )

        InfoCard(
            "PREPARATION",
            "Your preparation milestones will appear here."
        )
    }
}

@Composable
fun UpdatesScreen() {
    ScreenContent(
        "Updates & Resources",
        "Official conference information."
    ) {
        InfoCard(
            "ANNOUNCEMENTS",
            "There are no live announcements connected yet."
        )

        InfoCard(
            "BACKGROUND GUIDES",
            "Committee research and background guides will be listed here."
        )

        InfoCard(
            "RULES OF PROCEDURE",
            "Conference rules and procedural documents."
        )

        InfoCard(
            "DELEGATE HANDBOOK",
            "Important conference guidelines and information."
        )

        InfoCard(
            "RESOURCE LIBRARY",
            "Official Secretariat documents and resources will appear here."
        )
    }
}

@Composable
fun ProfileScreen(session: AurelisSession) {
    ScreenContent(
        "My Profile",
        "Your authenticated account information."
    ) {
        InfoCard(
            "REGISTERED EMAIL",
            session.email
        )

        InfoCard(
            "ACCOUNT ID",
            session.userId
        )

        InfoCard(
            "CONFERENCE",
            "AURELIS MUN 2027"
        )

        InfoCard(
            "DELEGATE DETAILS",
            "Your committee, country and other delegate details will be loaded from your delegate profile when the database mapping is confirmed."
        )
    }
}

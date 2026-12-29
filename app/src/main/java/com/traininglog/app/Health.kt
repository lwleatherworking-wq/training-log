package com.traininglog.app

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Build
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.Record
import androidx.health.connect.client.records.RestingHeartRateRecord
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.records.WeightRecord
import androidx.health.connect.client.records.metadata.Metadata
import androidx.health.connect.client.request.AggregateGroupByPeriodRequest
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import androidx.health.connect.client.units.Mass
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import org.json.JSONArray
import org.json.JSONObject
import java.time.Instant
import java.time.LocalDate
import java.time.Period
import java.time.ZoneId
import java.time.temporal.ChronoUnit

/** Lets the page run JavaScript (the callbacks below). */
fun interface JsSink { fun run(code: String) }

/**
 * Health Connect link: sends finished workouts and bodyweight to Health Connect,
 * and reads back steps and resting heart rate. Every call answers the page
 * through a window.__hc… callback, so nothing here blocks the screen.
 */
class Health(private val act: Activity, private val js: JsSink) {
    companion object {
        const val REQ = 11
        val PERMS = setOf(
            HealthPermission.getWritePermission(ExerciseSessionRecord::class),
            HealthPermission.getWritePermission(WeightRecord::class),
            HealthPermission.getReadPermission(WeightRecord::class),
            HealthPermission.getReadPermission(StepsRecord::class),
            HealthPermission.getReadPermission(RestingHeartRateRecord::class),
        )
        private const val PROVIDER = "com.google.android.apps.healthdata"
    }

    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)

    private fun sdk(): Int = HealthConnectClient.getSdkStatus(act, PROVIDER)
    private fun client() = HealthConnectClient.getOrCreate(act)
    private fun call(fn: String, json: String) = js.run("window.$fn&&window.$fn(" + JSONObject.quote(json) + ")")
    private fun short(p: String) = p.substringAfterLast('.')

    /** Reports {sdk: 1 unavailable | 2 needs update | 3 ready, granted: [...]} to window.__hcStatus. */
    fun status() {
        scope.launch {
            val s = sdk()
            var granted: Set<String> = emptySet()
            if (s == HealthConnectClient.SDK_AVAILABLE) {
                granted = try { client().permissionController.getGrantedPermissions() } catch (e: Exception) { emptySet() }
            }
            val out = JSONObject().put("sdk", s)
                .put("granted", JSONArray(granted.filter { it in PERMS }.map { short(it) }))
            call("__hcStatus", out.toString())
        }
    }

    /** Asks for permission, or opens the Play Store if Health Connect needs installing or updating. */
    fun connect() {
        val s = sdk()
        if (s == HealthConnectClient.SDK_AVAILABLE) {
            try {
                if (Build.VERSION.SDK_INT >= 34) {
                    // Android 14+: Health Connect is built in and its permissions are normal runtime permissions.
                    act.requestPermissions(PERMS.toTypedArray(), REQ)
                } else {
                    // Android 13 and older: the Health Connect app shows its own permission screen.
                    val intent = PermissionController.createRequestPermissionResultContract(PROVIDER).createIntent(act, PERMS)
                    act.startActivityForResult(intent, REQ)
                }
            } catch (e: Exception) {
                call("__hcError", "Couldn't open Health Connect: " + e.message)
            }
        } else {
            try {
                act.startActivity(Intent(Intent.ACTION_VIEW,
                    Uri.parse("market://details?id=$PROVIDER&url=healthconnect%3A%2F%2Fonboarding")))
            } catch (e: Exception) {
                act.startActivity(Intent(Intent.ACTION_VIEW,
                    Uri.parse("https://play.google.com/store/apps/details?id=$PROVIDER")))
            }
        }
    }

    /** Opens Health Connect's own settings, where permissions can be changed. */
    fun openSettings() {
        try {
            act.startActivity(Intent(HealthConnectClient.ACTION_HEALTH_CONNECT_SETTINGS))
        } catch (e: Exception) {
            call("__hcError", "Couldn't open Health Connect settings")
        }
    }

    private fun offset(t: Instant) = ZoneId.systemDefault().rules.getOffset(t)

    /** Workouts: [{id, title, notes, start, end, ver}] in ms. Re-sending the same id updates it. */
    fun writeWorkouts(json: String) {
        scope.launch {
            var n = 0
            var err = ""
            try {
                val a = JSONArray(json)
                val recs = ArrayList<Record>()
                for (i in 0 until a.length()) {
                    val w = a.getJSONObject(i)
                    val start = Instant.ofEpochMilli(w.getLong("start"))
                    var end = Instant.ofEpochMilli(w.getLong("end"))
                    if (!end.isAfter(start)) end = start.plusSeconds(60)
                    recs.add(ExerciseSessionRecord(
                        startTime = start,
                        startZoneOffset = offset(start),
                        endTime = end,
                        endZoneOffset = offset(end),
                        metadata = Metadata.manualEntry(
                            clientRecordId = "graft-w-" + w.getString("id"),
                            clientRecordVersion = w.optLong("ver", 1),
                        ),
                        exerciseType = ExerciseSessionRecord.EXERCISE_TYPE_STRENGTH_TRAINING,
                        title = w.optString("title").ifEmpty { null },
                        notes = w.optString("notes").ifEmpty { null },
                    ))
                }
                for (chunk in recs.chunked(100)) { client().insertRecords(chunk); n += chunk.size }
            } catch (e: Exception) {
                err = (e.javaClass.simpleName + " " + (e.message ?: "")).trim()
            }
            call("__hcWrote", JSONObject().put("kind", "workouts").put("n", n).put("error", err).toString())
        }
    }

    /** Bodyweight: [{id, t (ms), kg}]. */
    fun writeWeights(json: String) {
        scope.launch {
            var n = 0
            var err = ""
            try {
                val a = JSONArray(json)
                val recs = ArrayList<Record>()
                for (i in 0 until a.length()) {
                    val w = a.getJSONObject(i)
                    val t = Instant.ofEpochMilli(w.getLong("t"))
                    recs.add(WeightRecord(
                        time = t,
                        zoneOffset = offset(t),
                        weight = Mass.kilograms(w.getDouble("kg")),
                        metadata = Metadata.manualEntry(
                            clientRecordId = "graft-bw-" + w.getString("id"),
                            clientRecordVersion = 1,
                        ),
                    ))
                }
                for (chunk in recs.chunked(100)) { client().insertRecords(chunk); n += chunk.size }
            } catch (e: Exception) {
                err = (e.javaClass.simpleName + " " + (e.message ?: "")).trim()
            }
            call("__hcWrote", JSONObject().put("kind", "weights").put("n", n).put("error", err).toString())
        }
    }

    /** Steps for each of the last 7 days and the latest resting heart rates, to window.__hcData. */
    fun read() {
        scope.launch {
            val out = JSONObject()
            val zone = ZoneId.systemDefault()
            try {
                val today = LocalDate.now(zone)
                val res = client().aggregateGroupByPeriod(AggregateGroupByPeriodRequest(
                    metrics = setOf(StepsRecord.COUNT_TOTAL),
                    timeRangeFilter = TimeRangeFilter.between(today.minusDays(6).atStartOfDay(), today.plusDays(1).atStartOfDay()),
                    timeRangeSlicer = Period.ofDays(1),
                ))
                val steps = JSONArray()
                for (r in res) {
                    steps.put(JSONObject()
                        .put("day", r.startTime.toLocalDate().toString())
                        .put("n", r.result[StepsRecord.COUNT_TOTAL] ?: 0L))
                }
                out.put("steps", steps)
            } catch (e: Exception) {
                out.put("stepsError", e.javaClass.simpleName)
            }
            try {
                val r = client().readRecords(ReadRecordsRequest(
                    recordType = RestingHeartRateRecord::class,
                    timeRangeFilter = TimeRangeFilter.after(Instant.now().minus(30, ChronoUnit.DAYS)),
                    ascendingOrder = false,
                    pageSize = 14,
                ))
                val hr = JSONArray()
                for (x in r.records) hr.put(JSONObject().put("t", x.time.toEpochMilli()).put("bpm", x.beatsPerMinute))
                out.put("rhr", hr)
            } catch (e: Exception) {
                out.put("rhrError", e.javaClass.simpleName)
            }
            call("__hcData", out.toString())
        }
    }
}

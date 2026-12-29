package com.traininglog.app

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.os.Build
import androidx.health.connect.client.HealthConnectClient
import androidx.health.connect.client.PermissionController
import androidx.health.connect.client.permission.HealthPermission
import androidx.health.connect.client.records.ActiveCaloriesBurnedRecord
import androidx.health.connect.client.records.DistanceRecord
import androidx.health.connect.client.records.ExerciseSegment
import androidx.health.connect.client.records.ExerciseSessionRecord
import androidx.health.connect.client.records.Record
import androidx.health.connect.client.records.RestingHeartRateRecord
import androidx.health.connect.client.records.StepsRecord
import androidx.health.connect.client.records.WeightRecord
import androidx.health.connect.client.records.metadata.Metadata
import androidx.health.connect.client.request.AggregateGroupByPeriodRequest
import androidx.health.connect.client.request.ReadRecordsRequest
import androidx.health.connect.client.time.TimeRangeFilter
import androidx.health.connect.client.units.Energy
import androidx.health.connect.client.units.Length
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
            HealthPermission.getWritePermission(ActiveCaloriesBurnedRecord::class),
            HealthPermission.getWritePermission(DistanceRecord::class),
            HealthPermission.getWritePermission(WeightRecord::class),
            HealthPermission.getReadPermission(WeightRecord::class),
            HealthPermission.getReadPermission(StepsRecord::class),
            HealthPermission.getReadPermission(RestingHeartRateRecord::class),
        )
        private const val PROVIDER = "com.google.android.apps.healthdata"

        private val SESSION = mapOf(
            "STRENGTH_TRAINING" to ExerciseSessionRecord.EXERCISE_TYPE_STRENGTH_TRAINING,
            "RUNNING" to ExerciseSessionRecord.EXERCISE_TYPE_RUNNING,
            "RUNNING_TREADMILL" to ExerciseSessionRecord.EXERCISE_TYPE_RUNNING_TREADMILL,
            "BIKING" to ExerciseSessionRecord.EXERCISE_TYPE_BIKING,
            "BIKING_STATIONARY" to ExerciseSessionRecord.EXERCISE_TYPE_BIKING_STATIONARY,
            "ROWING_MACHINE" to ExerciseSessionRecord.EXERCISE_TYPE_ROWING_MACHINE,
            "WALKING" to ExerciseSessionRecord.EXERCISE_TYPE_WALKING,
            "HIKING" to ExerciseSessionRecord.EXERCISE_TYPE_HIKING,
            "ELLIPTICAL" to ExerciseSessionRecord.EXERCISE_TYPE_ELLIPTICAL,
            "STAIR_CLIMBING_MACHINE" to ExerciseSessionRecord.EXERCISE_TYPE_STAIR_CLIMBING_MACHINE,
            "SWIMMING_POOL" to ExerciseSessionRecord.EXERCISE_TYPE_SWIMMING_POOL,
            "HIIT" to ExerciseSessionRecord.EXERCISE_TYPE_HIGH_INTENSITY_INTERVAL_TRAINING,
            "CALISTHENICS" to ExerciseSessionRecord.EXERCISE_TYPE_CALISTHENICS,
        )
        private val SEGMENT = mapOf(
            "ARM_CURL" to ExerciseSegment.EXERCISE_SEGMENT_TYPE_ARM_CURL,
            "BACK_EXTENSION" to ExerciseSegment.EXERCISE_SEGMENT_TYPE_BACK_EXTENSION,
            "BARBELL_SHOULDER_PRESS" to ExerciseSegment.EXERCISE_SEGMENT_TYPE_BARBELL_SHOULDER_PRESS,
            "BENCH_PRESS" to ExerciseSegment.EXERCISE_SEGMENT_TYPE_BENCH_PRESS,
            "BURPEE" to ExerciseSegment.EXERCISE_SEGMENT_TYPE_BURPEE,
            "CRUNCH" to ExerciseSegment.EXERCISE_SEGMENT_TYPE_CRUNCH,
            "DEADLIFT" to ExerciseSegment.EXERCISE_SEGMENT_TYPE_DEADLIFT,
            "TRICEPS_EXTENSION" to ExerciseSegment.EXERCISE_SEGMENT_TYPE_DOUBLE_ARM_TRICEPS_EXTENSION,
            "FRONT_RAISE" to ExerciseSegment.EXERCISE_SEGMENT_TYPE_DUMBBELL_FRONT_RAISE,
            "LATERAL_RAISE" to ExerciseSegment.EXERCISE_SEGMENT_TYPE_DUMBBELL_LATERAL_RAISE,
            "DUMBBELL_ROW" to ExerciseSegment.EXERCISE_SEGMENT_TYPE_DUMBBELL_ROW,
            "LAT_PULL_DOWN" to ExerciseSegment.EXERCISE_SEGMENT_TYPE_LAT_PULL_DOWN,
            "LUNGE" to ExerciseSegment.EXERCISE_SEGMENT_TYPE_LUNGE,
            "PLANK" to ExerciseSegment.EXERCISE_SEGMENT_TYPE_PLANK,
            "PULL_UP" to ExerciseSegment.EXERCISE_SEGMENT_TYPE_PULL_UP,
            "SHOULDER_PRESS" to ExerciseSegment.EXERCISE_SEGMENT_TYPE_SHOULDER_PRESS,
            "SIT_UP" to ExerciseSegment.EXERCISE_SEGMENT_TYPE_SIT_UP,
            "SQUAT" to ExerciseSegment.EXERCISE_SEGMENT_TYPE_SQUAT,
            "JUMPING_JACK" to ExerciseSegment.EXERCISE_SEGMENT_TYPE_JUMPING_JACK,
            "JUMP_ROPE" to ExerciseSegment.EXERCISE_SEGMENT_TYPE_JUMP_ROPE,
            "WEIGHTLIFTING" to ExerciseSegment.EXERCISE_SEGMENT_TYPE_WEIGHTLIFTING,
            "OTHER" to ExerciseSegment.EXERCISE_SEGMENT_TYPE_OTHER_WORKOUT,
        )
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

    /**
     * Workouts: [{id, title, notes, start, end, ver, type, kcal, km, segs:[{s, e, type, reps}]}] in ms.
     * Each becomes an exercise session (with a segment per set), plus active calories and distance
     * if allowed. Re-sending the same id with a higher ver updates it instead of adding a copy.
     */
    fun writeWorkouts(json: String) {
        scope.launch {
            var n = 0
            var err = ""
            try {
                val granted = client().permissionController.getGrantedPermissions()
                val canCal = HealthPermission.getWritePermission(ActiveCaloriesBurnedRecord::class) in granted
                val canDist = HealthPermission.getWritePermission(DistanceRecord::class) in granted
                val a = JSONArray(json)
                for (i in 0 until a.length()) {
                    val w = a.getJSONObject(i)
                    val id = w.getString("id")
                    val ver = w.optLong("ver", 1)
                    val start = Instant.ofEpochMilli(w.getLong("start"))
                    var end = Instant.ofEpochMilli(w.getLong("end"))
                    if (!end.isAfter(start)) end = start.plusSeconds(60)
                    val type = SESSION[w.optString("type")] ?: ExerciseSessionRecord.EXERCISE_TYPE_STRENGTH_TRAINING
                    val segs = ArrayList<ExerciseSegment>()
                    val sa = w.optJSONArray("segs")
                    if (sa != null) for (k in 0 until sa.length()) {
                        val g = sa.getJSONObject(k)
                        val gs = Instant.ofEpochMilli(g.getLong("s"))
                        val ge = Instant.ofEpochMilli(g.getLong("e"))
                        if (gs.isBefore(start) || ge.isAfter(end) || !ge.isAfter(gs)) continue
                        segs.add(ExerciseSegment(
                            startTime = gs, endTime = ge,
                            segmentType = SEGMENT[g.optString("type")] ?: ExerciseSegment.EXERCISE_SEGMENT_TYPE_OTHER_WORKOUT,
                            repetitions = g.optInt("reps", 0),
                        ))
                    }
                    fun session(withSegs: Boolean) = ExerciseSessionRecord(
                        startTime = start,
                        startZoneOffset = offset(start),
                        endTime = end,
                        endZoneOffset = offset(end),
                        metadata = Metadata.manualEntry(clientRecordId = "graft-w-$id", clientRecordVersion = ver),
                        exerciseType = type,
                        title = w.optString("title").ifEmpty { null },
                        notes = w.optString("notes").ifEmpty { null },
                        segments = if (withSegs) segs else emptyList(),
                    )
                    val recs = ArrayList<Record>()
                    // A segment type Health Connect won't accept for this session type would fail the whole
                    // workout, so fall back to the session without segments rather than losing it.
                    recs.add(try { session(true) } catch (e: IllegalArgumentException) { session(false) })
                    val kcal = w.optDouble("kcal", 0.0)
                    if (canCal && kcal > 0) recs.add(ActiveCaloriesBurnedRecord(
                        startTime = start, startZoneOffset = offset(start),
                        endTime = end, endZoneOffset = offset(end),
                        energy = Energy.kilocalories(kcal),
                        metadata = Metadata.manualEntry(clientRecordId = "graft-cal-$id", clientRecordVersion = ver),
                    ))
                    val km = w.optDouble("km", 0.0)
                    if (canDist && km > 0) recs.add(DistanceRecord(
                        startTime = start, startZoneOffset = offset(start),
                        endTime = end, endZoneOffset = offset(end),
                        distance = Length.kilometers(km),
                        metadata = Metadata.manualEntry(clientRecordId = "graft-dist-$id", clientRecordVersion = ver),
                    ))
                    try {
                        client().insertRecords(recs)
                    } catch (e: IllegalArgumentException) {
                        recs[0] = session(false)
                        client().insertRecords(recs)
                    }
                    n++
                }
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

package com.example.myapplication

import android.content.Context
import android.net.Uri
import com.google.mlkit.vision.barcode.BarcodeScannerOptions
import com.google.mlkit.vision.barcode.BarcodeScanning
import com.google.mlkit.vision.barcode.common.Barcode
import com.google.mlkit.vision.common.InputImage
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withContext

// QR을 읽지 못한 이유를 화면에 전달합니다.
class QrExtractionException(message: String) : Exception(message)

// 선택한 이미지에서 QR 하나를 읽어 문자열을 반환합니다.
suspend fun extractQrValue(
    context: Context,
    imageUri: Uri
): String {
    val appContext = context.applicationContext

    // 이미지 파일은 백그라운드에서 읽습니다.
    val image = withContext(Dispatchers.IO) {
        InputImage.fromFilePath(appContext, imageUri)
    }

    // 다른 바코드는 제외하고 QR 코드만 인식합니다.
    val options = BarcodeScannerOptions.Builder()
        .setBarcodeFormats(Barcode.FORMAT_QR_CODE)
        .build()

    val scanner = BarcodeScanning.getClient(options)

    val task = try {
        scanner.process(image)
    } catch (e: Exception) {
        scanner.close()
        throw e
    }

    // 화면에서 기다리기를 취소해도 실제 인식이 끝나면 자원을 해제합니다.
    task.addOnCompleteListener {
        scanner.close()
    }

    val barcodes = task.await()

    if (barcodes.isEmpty()) {
        throw QrExtractionException(
            "이미지에서 QR 코드를 찾지 못했습니다."
        )
    }

    if (barcodes.size > 1) {
        throw QrExtractionException(
            "QR 코드가 하나만 있는 이미지를 선택하세요."
        )
    }

    val barcode = barcodes.single()

    // URL로 인식되면 주소를, 그렇지 않으면 원문을 가져옵니다.
    val decodedValue = barcode.url?.url ?: barcode.rawValue

    if (decodedValue.isNullOrBlank()) {
        throw QrExtractionException(
            "QR 코드의 내용을 읽을 수 없습니다."
        )
    }

    return decodedValue
}


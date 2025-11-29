-- MySQL dump 10.13  Distrib 8.0.38, for Win64 (x86_64)
--
-- Host: localhost    Database: fleet_db
-- ------------------------------------------------------
-- Server version	8.0.39

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `bookings`
--

DROP TABLE IF EXISTS `bookings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `bookings` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `vehicleId` int unsigned NOT NULL,
  `userId` int unsigned NOT NULL,
  `startDate` datetime NOT NULL,
  `endDate` datetime NOT NULL,
  `purpose` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `projectCode` varchar(64) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `costCenter` varchar(64) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` enum('pending','approved','rejected','completed') COLLATE utf8mb4_unicode_ci DEFAULT 'pending',
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  `department` varchar(64) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `approverId` int unsigned DEFAULT NULL,
  `approvedAt` datetime DEFAULT NULL,
  `approvalNote` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_bookings_vehicleId` (`vehicleId`),
  KEY `idx_bookings_userId` (`userId`),
  KEY `approverId` (`approverId`),
  CONSTRAINT `bookings_ibfk_101` FOREIGN KEY (`vehicleId`) REFERENCES `vehicles` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `bookings_ibfk_102` FOREIGN KEY (`userId`) REFERENCES `users` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `bookings_ibfk_103` FOREIGN KEY (`approverId`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `bookings`
--

LOCK TABLES `bookings` WRITE;
/*!40000 ALTER TABLE `bookings` DISABLE KEYS */;
INSERT INTO `bookings` VALUES (1,1,2,'2025-11-18 12:06:00','2026-01-08 12:06:00','Delivering food','12','LLB','completed','2025-11-18 12:06:31','2025-11-18 12:06:46',NULL,2,'2025-11-18 12:06:42','Approved'),(2,2,2,'2025-11-18 12:35:00','2025-11-29 12:35:00','Data Collection','14','IT','completed','2025-11-18 12:36:29','2025-11-18 12:36:45',NULL,2,'2025-11-18 12:36:32','Approved'),(3,1,2,'2025-11-18 12:52:00','2025-12-03 14:54:00','Data Transfer','34','LT','completed','2025-11-18 12:52:53','2025-11-18 12:52:59',NULL,2,'2025-11-18 12:52:58','Approved'),(4,2,2,'2025-11-21 10:33:00','2026-02-12 10:33:00','Deployment of New Staff','25','SSF','completed','2025-11-21 10:34:58','2025-11-21 10:35:25',NULL,2,'2025-11-21 10:35:12','Approved'),(5,14,3,'2025-11-22 12:36:00','2026-11-22 12:36:00','Data ','12','LT','completed','2025-11-22 03:16:31','2025-11-22 13:01:47',NULL,2,'2025-11-22 03:36:20','Approved');
/*!40000 ALTER TABLE `bookings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `compliance`
--

DROP TABLE IF EXISTS `compliance`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `compliance` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `vehicleId` int unsigned DEFAULT NULL,
  `driverId` int unsigned DEFAULT NULL,
  `type` enum('license_expiry','insurance_expiry','violation','accident','license_suspension') COLLATE utf8mb4_unicode_ci NOT NULL,
  `date` date NOT NULL,
  `expiryDate` date DEFAULT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `severity` enum('low','medium','high','critical') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'medium',
  `status` enum('active','resolved','warning') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active',
  `resolvedAt` datetime DEFAULT NULL,
  `resolvedBy` int unsigned DEFAULT NULL,
  `documents` json DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `vehicleId` (`vehicleId`),
  KEY `driverId` (`driverId`),
  KEY `resolvedBy` (`resolvedBy`),
  CONSTRAINT `compliance_ibfk_103` FOREIGN KEY (`vehicleId`) REFERENCES `vehicles` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `compliance_ibfk_104` FOREIGN KEY (`driverId`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `compliance_ibfk_105` FOREIGN KEY (`resolvedBy`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `compliance`
--

LOCK TABLES `compliance` WRITE;
/*!40000 ALTER TABLE `compliance` DISABLE KEYS */;
INSERT INTO `compliance` VALUES (1,1,NULL,'license_expiry','2025-11-21','2025-11-22','The driver was found using an expired driver\'s license','medium','resolved','2025-11-21 10:47:17',2,NULL,'2025-11-21 10:46:56','2025-11-21 10:47:17'),(5,14,NULL,'accident','2025-11-22','2025-11-22','the driver for this vehicle was involved in an accident','critical','resolved','2025-11-22 14:30:41',2,NULL,'2025-11-22 14:30:12','2025-11-22 14:30:41');
/*!40000 ALTER TABLE `compliance` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `costs`
--

DROP TABLE IF EXISTS `costs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `costs` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `vehicleId` int unsigned NOT NULL,
  `date` date NOT NULL,
  `category` enum('fuel','maintenance','toll','parking','other') COLLATE utf8mb4_unicode_ci NOT NULL,
  `amountZmw` decimal(12,2) NOT NULL,
  `notes` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `projectCode` varchar(64) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `costCenter` varchar(64) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `receiptUrl` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_costs_vehicleId` (`vehicleId`),
  CONSTRAINT `costs_ibfk_1` FOREIGN KEY (`vehicleId`) REFERENCES `vehicles` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `costs`
--

LOCK TABLES `costs` WRITE;
/*!40000 ALTER TABLE `costs` DISABLE KEYS */;
INSERT INTO `costs` VALUES (1,2,'2025-11-18','fuel',500.00,'This Vehicle needs money for fuel to continue with the objective ','34','LT',NULL,'2025-11-18 13:18:37','2025-11-18 13:18:37'),(2,1,'2025-11-18','toll',40.00,'Need money for toll fee during the trip this vehicle will be used for ','34','LT',NULL,'2025-11-18 13:25:52','2025-11-18 13:25:52'),(3,14,'2025-11-22','maintenance',5000.00,'This vehicle needs cash for new tires ','12','LT',NULL,'2025-11-22 13:06:26','2025-11-22 13:06:26');
/*!40000 ALTER TABLE `costs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `inspections`
--

DROP TABLE IF EXISTS `inspections`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `inspections` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `vehicleId` int unsigned NOT NULL,
  `tripId` int unsigned DEFAULT NULL,
  `date` date NOT NULL,
  `type` enum('pre-trip','post-trip','periodic','incident') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pre-trip',
  `inspectorId` int unsigned DEFAULT NULL,
  `odometerKm` int unsigned DEFAULT NULL,
  `status` enum('passed','failed','conditional') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'passed',
  `notes` text COLLATE utf8mb4_unicode_ci,
  `issues` json DEFAULT NULL,
  `photos` json DEFAULT NULL,
  `videos` json DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `vehicleId` (`vehicleId`),
  KEY `tripId` (`tripId`),
  KEY `inspectorId` (`inspectorId`),
  CONSTRAINT `inspections_ibfk_103` FOREIGN KEY (`vehicleId`) REFERENCES `vehicles` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `inspections_ibfk_104` FOREIGN KEY (`tripId`) REFERENCES `trips` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `inspections_ibfk_105` FOREIGN KEY (`inspectorId`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `inspections`
--

LOCK TABLES `inspections` WRITE;
/*!40000 ALTER TABLE `inspections` DISABLE KEYS */;
INSERT INTO `inspections` VALUES (1,14,NULL,'2025-11-22','pre-trip',2,300,'passed','inspect the tires of this vehicle ','[\"tires\", \"brakes\"]',NULL,NULL,'2025-11-22 14:14:49','2025-11-22 14:14:49');
/*!40000 ALTER TABLE `inspections` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `maintenance`
--

DROP TABLE IF EXISTS `maintenance`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `maintenance` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `vehicleId` int unsigned NOT NULL,
  `date` date NOT NULL,
  `type` enum('service','repair','inspection','license','insurance') COLLATE utf8mb4_unicode_ci NOT NULL,
  `notes` varchar(1024) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `costZmw` decimal(12,2) DEFAULT NULL,
  `receiptUrl` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  `status` enum('scheduled','completed','cancelled') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'completed',
  `scheduledFor` date DEFAULT NULL,
  `projectCode` varchar(64) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `costCenter` varchar(64) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `attachments` json DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_maintenance_vehicleId` (`vehicleId`),
  CONSTRAINT `maintenance_ibfk_1` FOREIGN KEY (`vehicleId`) REFERENCES `vehicles` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `maintenance`
--

LOCK TABLES `maintenance` WRITE;
/*!40000 ALTER TABLE `maintenance` DISABLE KEYS */;
INSERT INTO `maintenance` VALUES (1,2,'2025-11-18','inspection','Kindly check the appearance of this vehicle, body checks tires',300.00,NULL,'2025-11-18 13:13:33','2025-11-18 13:13:33','completed',NULL,'34','LLB',NULL),(2,1,'2025-11-21','insurance','This vehicle needs to renew the insurance subscription ',3000.00,NULL,'2025-11-21 10:38:43','2025-11-21 10:38:52','completed','2025-11-21','12','LLB',NULL),(3,14,'2025-11-22','repair','This vehicle needs new tires',5000.00,NULL,'2025-11-22 13:05:04','2025-11-22 13:05:04','completed',NULL,'12','LT',NULL);
/*!40000 ALTER TABLE `maintenance` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `reminders`
--

DROP TABLE IF EXISTS `reminders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `reminders` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `vehicleId` int unsigned DEFAULT NULL,
  `type` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `message` varchar(512) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `dueDate` datetime DEFAULT NULL,
  `status` varchar(32) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `sentAt` datetime DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `vehicleId` (`vehicleId`),
  CONSTRAINT `reminders_ibfk_1` FOREIGN KEY (`vehicleId`) REFERENCES `vehicles` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `reminders`
--

LOCK TABLES `reminders` WRITE;
/*!40000 ALTER TABLE `reminders` DISABLE KEYS */;
/*!40000 ALTER TABLE `reminders` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `telematics`
--

DROP TABLE IF EXISTS `telematics`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `telematics` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `vehicleId` int unsigned NOT NULL,
  `tripId` int unsigned DEFAULT NULL,
  `timestamp` datetime NOT NULL,
  `latitude` decimal(10,8) NOT NULL,
  `longitude` decimal(11,8) NOT NULL,
  `speed` decimal(6,2) DEFAULT NULL,
  `heading` decimal(5,2) DEFAULT NULL,
  `altitude` decimal(8,2) DEFAULT NULL,
  `fuelLevel` decimal(5,2) DEFAULT NULL,
  `engineRpm` int DEFAULT NULL,
  `engineTemp` decimal(5,2) DEFAULT NULL,
  `batteryVoltage` decimal(4,2) DEFAULT NULL,
  `odometerKm` int unsigned DEFAULT NULL,
  `eventType` enum('location','ignition_on','ignition_off','speed_alert','geofence','maintenance_reminder') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `metadata` json DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  KEY `telematics_vehicle_id_timestamp` (`vehicleId`,`timestamp`),
  KEY `telematics_trip_id` (`tripId`),
  CONSTRAINT `telematics_ibfk_69` FOREIGN KEY (`vehicleId`) REFERENCES `vehicles` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `telematics_ibfk_70` FOREIGN KEY (`tripId`) REFERENCES `trips` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=29 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `telematics`
--

LOCK TABLES `telematics` WRITE;
/*!40000 ALTER TABLE `telematics` DISABLE KEYS */;
INSERT INTO `telematics` VALUES (1,2,NULL,'2025-11-22 01:53:52',-15.39135230,28.33429164,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2025-11-22 01:53:52','2025-11-22 01:53:52'),(2,2,NULL,'2025-11-22 01:54:39',-15.39142833,28.33430982,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2025-11-22 01:54:39','2025-11-22 01:54:39'),(3,2,NULL,'2025-11-22 01:55:13',-15.39146349,28.33433528,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2025-11-22 01:55:13','2025-11-22 01:55:13'),(4,2,NULL,'2025-11-22 01:55:42',-15.39148062,28.33433875,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2025-11-22 01:55:42','2025-11-22 01:55:42'),(5,2,NULL,'2025-11-22 01:56:52',-15.39144027,28.33433074,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2025-11-22 01:56:52','2025-11-22 01:56:52'),(6,2,NULL,'2025-11-22 01:57:03',-15.39151161,28.33434910,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2025-11-22 01:57:03','2025-11-22 01:57:03'),(7,2,NULL,'2025-11-22 01:57:14',-15.39147972,28.33431952,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2025-11-22 01:57:14','2025-11-22 01:57:14'),(8,2,NULL,'2025-11-22 01:57:37',-15.39134625,28.33428559,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2025-11-22 01:57:37','2025-11-22 01:57:37'),(9,2,NULL,'2025-11-22 01:58:13',-15.39142833,28.33430982,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2025-11-22 01:58:13','2025-11-22 01:58:13'),(10,2,NULL,'2025-11-22 02:00:48',-15.39135302,28.33428842,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2025-11-22 02:00:48','2025-11-22 02:00:48'),(11,2,NULL,'2025-11-22 02:04:39',-15.39126697,28.33424762,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2025-11-22 02:04:39','2025-11-22 02:04:39'),(12,2,NULL,'2025-11-22 02:04:45',-15.39126697,28.33424762,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2025-11-22 02:04:45','2025-11-22 02:04:45'),(13,2,NULL,'2025-11-22 02:06:00',-15.39126697,28.33424762,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2025-11-22 02:06:00','2025-11-22 02:06:00'),(14,2,NULL,'2025-11-22 02:06:53',-15.39124000,28.33422500,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2025-11-22 02:06:53','2025-11-22 02:06:53'),(15,2,NULL,'2025-11-22 02:09:14',-15.39134709,28.33428313,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2025-11-22 02:09:14','2025-11-22 02:09:14'),(16,3,NULL,'2025-11-22 03:08:28',-15.39114595,28.33422478,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2025-11-22 03:08:28','2025-11-22 03:08:28'),(17,3,NULL,'2025-11-22 03:09:07',-15.39134343,28.33428287,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2025-11-22 03:09:07','2025-11-22 03:09:07'),(18,3,NULL,'2025-11-22 03:10:17',-15.39139214,28.33430083,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2025-11-22 03:10:17','2025-11-22 03:10:17'),(19,14,NULL,'2025-11-22 03:33:53',-15.39118247,28.33424093,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2025-11-22 03:33:53','2025-11-22 03:33:53'),(20,14,NULL,'2025-11-22 13:06:51',-15.39116426,28.33422742,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2025-11-22 13:06:51','2025-11-22 13:06:51'),(21,14,NULL,'2025-11-22 13:07:02',-15.39118710,28.33424005,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2025-11-22 13:07:02','2025-11-22 13:07:02'),(22,14,NULL,'2025-11-22 13:07:28',-15.39134600,28.33428194,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2025-11-22 13:07:28','2025-11-22 13:07:28'),(23,14,NULL,'2025-11-22 13:08:14',-15.39134600,28.33428194,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2025-11-22 13:08:14','2025-11-22 13:08:14'),(24,14,NULL,'2025-11-22 13:08:25',-15.39144063,28.33432804,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2025-11-22 13:08:25','2025-11-22 13:08:25'),(25,14,NULL,'2025-11-22 13:09:04',-15.39144063,28.33432804,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2025-11-22 13:09:04','2025-11-22 13:09:04'),(26,14,NULL,'2025-11-22 13:09:04',-15.39144063,28.33432804,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2025-11-22 13:09:04','2025-11-22 13:09:04'),(27,14,NULL,'2025-11-22 13:09:29',-15.39144796,28.33433118,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2025-11-22 13:09:29','2025-11-22 13:09:29'),(28,3,NULL,'2025-11-23 20:57:30',-15.39126922,28.33428265,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2025-11-23 20:57:30','2025-11-23 20:57:30');
/*!40000 ALTER TABLE `telematics` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `trips`
--

DROP TABLE IF EXISTS `trips`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `trips` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `vehicleId` int unsigned NOT NULL,
  `date` date NOT NULL,
  `startOdometerKm` int unsigned NOT NULL,
  `endOdometerKm` int unsigned NOT NULL,
  `route` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `purpose` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `projectCode` varchar(64) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `costCenter` varchar(64) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `fuelLiters` decimal(10,2) DEFAULT NULL,
  `fuelReceiptUrl` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  `bookingId` int unsigned DEFAULT NULL,
  `driverId` int unsigned DEFAULT NULL,
  `startTime` datetime DEFAULT NULL,
  `endTime` datetime DEFAULT NULL,
  `startLocation` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `endLocation` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `distanceKm` decimal(10,2) DEFAULT NULL,
  `department` varchar(64) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `fuelCostZmw` decimal(12,2) DEFAULT NULL,
  `receipts` json DEFAULT NULL,
  `photos` json DEFAULT NULL,
  `status` enum('scheduled','in-progress','completed','cancelled') COLLATE utf8mb4_unicode_ci DEFAULT 'completed',
  `notes` text COLLATE utf8mb4_unicode_ci,
  PRIMARY KEY (`id`),
  KEY `idx_trips_vehicleId` (`vehicleId`),
  KEY `bookingId` (`bookingId`),
  KEY `driverId` (`driverId`),
  CONSTRAINT `trips_ibfk_97` FOREIGN KEY (`vehicleId`) REFERENCES `vehicles` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `trips_ibfk_98` FOREIGN KEY (`bookingId`) REFERENCES `bookings` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `trips_ibfk_99` FOREIGN KEY (`driverId`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `trips`
--

LOCK TABLES `trips` WRITE;
/*!40000 ALTER TABLE `trips` DISABLE KEYS */;
INSERT INTO `trips` VALUES (1,2,'2025-11-18',1,200,'Lusaka - Ndola','Data Collection','34','LT',19.99,NULL,'2025-11-18 12:54:59','2025-11-18 12:54:59',NULL,2,NULL,NULL,'Lusaka office','Ndola',199.00,NULL,NULL,NULL,NULL,'completed',NULL),(2,14,'2025-11-22',0,300,'lusaka - mbala','Data','12','LT',40.00,NULL,'2025-11-22 03:38:16','2025-11-22 03:38:16',NULL,2,NULL,NULL,'lusaka','mbala',NULL,NULL,NULL,NULL,NULL,'completed',NULL),(3,14,'2025-11-22',0,180,'Ndola - Kitwe','Verification Purpose','12','LT',25.00,NULL,'2025-11-22 13:03:53','2025-11-22 13:03:53',NULL,2,NULL,NULL,'Ndola','Kitwe',NULL,NULL,NULL,NULL,NULL,'completed',NULL);
/*!40000 ALTER TABLE `trips` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL,
  `passwordHash` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` enum('driver','admin','finance') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'driver',
  `isActive` tinyint(1) DEFAULT '1',
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_users_email` (`email`),
  UNIQUE KEY `email` (`email`),
  UNIQUE KEY `email_2` (`email`),
  UNIQUE KEY `email_3` (`email`),
  UNIQUE KEY `email_4` (`email`),
  UNIQUE KEY `email_5` (`email`),
  UNIQUE KEY `email_6` (`email`),
  UNIQUE KEY `email_7` (`email`),
  UNIQUE KEY `email_8` (`email`),
  UNIQUE KEY `email_9` (`email`),
  UNIQUE KEY `email_10` (`email`),
  UNIQUE KEY `email_11` (`email`),
  UNIQUE KEY `email_12` (`email`),
  UNIQUE KEY `email_13` (`email`),
  UNIQUE KEY `email_14` (`email`),
  UNIQUE KEY `email_15` (`email`),
  UNIQUE KEY `email_16` (`email`),
  UNIQUE KEY `email_17` (`email`),
  UNIQUE KEY `email_18` (`email`),
  UNIQUE KEY `email_19` (`email`),
  UNIQUE KEY `email_20` (`email`),
  UNIQUE KEY `email_21` (`email`),
  UNIQUE KEY `email_22` (`email`),
  UNIQUE KEY `email_23` (`email`),
  UNIQUE KEY `email_24` (`email`),
  UNIQUE KEY `email_25` (`email`),
  UNIQUE KEY `email_26` (`email`),
  UNIQUE KEY `email_27` (`email`),
  UNIQUE KEY `email_28` (`email`),
  UNIQUE KEY `email_29` (`email`),
  UNIQUE KEY `email_30` (`email`),
  UNIQUE KEY `email_31` (`email`),
  UNIQUE KEY `email_32` (`email`),
  UNIQUE KEY `email_33` (`email`),
  UNIQUE KEY `email_34` (`email`),
  UNIQUE KEY `email_35` (`email`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'Demo Admin','demo.admin@wvz.org','$2a$10$8sXfxlqYzQplbF0WZFTZ2.8gGIAQzX9XqZf8VuFeUt/iBa9xppnWK','admin',1,'2025-11-17 09:49:32','2025-11-17 09:49:32'),(2,'WVZ Admin','admin@wvz.org','$2b$10$tbi3v/vJkfNGYCd6PQgoFOKs93GtHl4CvqNcxB3Q2fU77nT4Z1M5G','admin',1,'2025-11-17 08:19:28','2025-11-17 08:19:28'),(3,'Honest Mwila','hmwila@wvz.org','$2b$10$txx/JMFV3ClnDzSJj5Sq6u9fdhEYTaqlN0mFJn4gtYcCuqGjEZsMy','finance',1,'2025-11-22 01:43:12','2025-11-22 01:43:12'),(4,'susan','susan@we.com','$2b$10$pgzqzbPGrLTEtBvnS1YcrONsizl8uvNuYF5wSXuxwj6VlzQNg2n4m','finance',1,'2025-11-23 16:30:25','2025-11-23 16:30:25');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `vehicles`
--

DROP TABLE IF EXISTS `vehicles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `vehicles` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `plateNumber` varchar(32) COLLATE utf8mb4_unicode_ci NOT NULL,
  `make` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `model` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `year` int DEFAULT NULL,
  `fuelType` enum('petrol','diesel','hybrid','electric') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `odometerKm` int unsigned DEFAULT '0',
  `licenseExpiry` date DEFAULT NULL,
  `insuranceExpiry` date DEFAULT NULL,
  `isActive` tinyint(1) DEFAULT '1',
  `createdAt` datetime NOT NULL,
  `updatedAt` datetime NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_vehicles_plate` (`plateNumber`),
  UNIQUE KEY `plateNumber` (`plateNumber`),
  UNIQUE KEY `plateNumber_2` (`plateNumber`),
  UNIQUE KEY `plateNumber_3` (`plateNumber`),
  UNIQUE KEY `plateNumber_4` (`plateNumber`),
  UNIQUE KEY `plateNumber_5` (`plateNumber`),
  UNIQUE KEY `plateNumber_6` (`plateNumber`),
  UNIQUE KEY `plateNumber_7` (`plateNumber`),
  UNIQUE KEY `plateNumber_8` (`plateNumber`),
  UNIQUE KEY `plateNumber_9` (`plateNumber`),
  UNIQUE KEY `plateNumber_10` (`plateNumber`),
  UNIQUE KEY `plateNumber_11` (`plateNumber`),
  UNIQUE KEY `plateNumber_12` (`plateNumber`),
  UNIQUE KEY `plateNumber_13` (`plateNumber`),
  UNIQUE KEY `plateNumber_14` (`plateNumber`),
  UNIQUE KEY `plateNumber_15` (`plateNumber`),
  UNIQUE KEY `plateNumber_16` (`plateNumber`),
  UNIQUE KEY `plateNumber_17` (`plateNumber`),
  UNIQUE KEY `plateNumber_18` (`plateNumber`),
  UNIQUE KEY `plateNumber_19` (`plateNumber`),
  UNIQUE KEY `plateNumber_20` (`plateNumber`),
  UNIQUE KEY `plateNumber_21` (`plateNumber`),
  UNIQUE KEY `plateNumber_22` (`plateNumber`),
  UNIQUE KEY `plateNumber_23` (`plateNumber`),
  UNIQUE KEY `plateNumber_24` (`plateNumber`),
  UNIQUE KEY `plateNumber_25` (`plateNumber`),
  UNIQUE KEY `plateNumber_26` (`plateNumber`),
  UNIQUE KEY `plateNumber_27` (`plateNumber`),
  UNIQUE KEY `plateNumber_28` (`plateNumber`),
  UNIQUE KEY `plateNumber_29` (`plateNumber`),
  UNIQUE KEY `plateNumber_30` (`plateNumber`),
  UNIQUE KEY `plateNumber_31` (`plateNumber`),
  UNIQUE KEY `plateNumber_32` (`plateNumber`),
  UNIQUE KEY `plateNumber_33` (`plateNumber`),
  UNIQUE KEY `plateNumber_34` (`plateNumber`),
  UNIQUE KEY `plateNumber_35` (`plateNumber`)
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `vehicles`
--

LOCK TABLES `vehicles` WRITE;
/*!40000 ALTER TABLE `vehicles` DISABLE KEYS */;
INSERT INTO `vehicles` VALUES (1,'CAD 1234','Toyota','Land Cruser',2010,NULL,180,'2026-06-22','2026-07-08',1,'2025-11-17 08:21:18','2025-11-17 08:21:18'),(2,'ADD','Benz','C200',2012,'petrol',200,'2026-09-30','2027-03-30',1,'2025-11-18 11:25:01','2025-11-18 11:25:01'),(3,'ABA','Toyota','Prado',2014,'petrol',180,'2026-07-24','2026-09-07',1,'2025-11-18 13:20:54','2025-11-18 13:20:54'),(14,'BBA','Nissan','GTR',2016,NULL,300,'2026-07-15','2026-05-20',1,'2025-11-22 01:29:29','2025-11-22 01:29:29');
/*!40000 ALTER TABLE `vehicles` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2025-11-26  9:48:20

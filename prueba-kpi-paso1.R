library(RODBC)
library(dplyr)
library(zoo)
library(lubridate)


# Indicamos que municipios hay en cada distrito
axarquia <- c("Borge (El)","Canillas de Aceituno","Alcaucín","Alfarnate","Alfarnatejo",
              "Algarrobo","Almáchar","Árchez","Arenas","Benamargosa","Benamocarra",
              "Canillas de Albaida","Casabermeja","Colmenar","Comares","Cómpeta",
              "Cútar","Frigiliana","Iznate","Nerja","Periana","Riogordo","Salares",
              "Sayalonga","Sedella","Torrox","Vélez-Málaga","Viñuela", "Axarquía")

costadelsol <- c("Benahavís","Benalmádena","Casares","Estepona","Fuengirola","Istán",
                 "Manilva","Marbella","Mijas","Ojén","Torremolinos","Costa del Sol")


lavega <- c("Alameda","Almargen","Antequera","Archidona","Campillos","Cañete la Real",
            "Cuevas Bajas","Cuevas de San Marcos","Fuente de Piedra","Humilladero",
            "Mollina","Sierra de Yeguas","Teba","Valle de Abdalajís","Villanueva de Algaidas",
            "Villanueva de la Concepción","Villanueva de Tapia","Villanueva del Rosario",
            "Villanueva del Trabuco","La Vega")

malagadistrito <- c("Almogía","Macharaviaya","Málaga (capital)","Moclinejo",
                    "Rincón de la Victoria","Totalán","Málaga (distrito)")

serrania <- c("Algatocín","Alpandeire","Arriate","Atajate","Benadalid","Benalauría",
              "Benaoján","Benarrabá","Burgo (El)","Cartajima","Cortes de la Frontera",
              "Cuevas del Becerro","Faraján","Gaucín","Genalguacil","Igualeja",
              "Jimera de Líbar","Jubrique","Júzcar","Montecorto","Montejaque","Parauta",
              "Pujerra","Ronda","Serrato","Serranía")

valledelguadalhorce <- c("Alhaurín de la Torre","Alhaurín el Grande","Álora","Alozaina",
                         "Ardales","Carratraca","Cártama","Casarabonela","Coín","Guaro",
                         "Monda","Pizarra","Tolox","Yunquera","Valle del Guadalhorce")






odbc_con <- odbcConnect("LAPTOP-PADOE896")

# INGRESOS
serie_actualizada <- sqlQuery(odbc_con, "SELECT *
                                         FROM covid.dbo.SERIE_CORREGIDA;")




# INGRESOS
hospitales <- sqlQuery(odbc_con, "SELECT *
                                  FROM covid.dbo.HOSPITALIZADOS;")

hospitales <- hospitales %>% arrange(fecha) %>% mutate(hospitalizados = total - UCI,
                                                       ocupacion_hospitalizados = round(total*100/(2506+441), 2),
                                                       ocupacion_UCI = round(UCI*100/441, 2),
                                                       semanal = ((total*100)/lag(total, 7))-100,
                                                       ocupacion_hospitalizados_anterior = round(total*100/(2226+206), 2),
                                                       ocupacion_UCI_anterior = round(UCI*100/266, 2)) 

hospitales$fecha <- as.Date(hospitales$fecha)






# MAYORES DE 65 AÑOS
poblacion_mayor_municipio <- sqlQuery(odbc_con, "SELECT *
                                                 FROM covid.dbo.POBLACION_MAYOR;")

datos_mayores <- sqlQuery(odbc_con, "SELECT *
                                     FROM covid.dbo.INFORME_MAYOR;")

datos_mayores$fecha <- as.Date(datos_mayores$fecha)

datos_mayores <- datos_mayores %>% inner_join(poblacion_mayor_municipio) %>% mutate(tasa_PDIA_14_dias = Confirmados_PDIA_14_dias*100000/poblacion, 
                                                                                    tasa_PDIA_7_dias = Confirmados_PDIA_7_dias*100000/poblacion)





# INFORME GENERAL
datos <- sqlQuery(odbc_con, "SELECT *
                    FROM covid.dbo.INFORME
                    WHERE territorio <> 'Municipio de Málaga sin especificar'
                    ORDER BY fecha ASC;")

datos$fecha <- as.Date(datos$fecha)

datos$confirmados_PDIA[is.na(datos$confirmados_PDIA)] <- 0
datos$confirmados_PDIA_14_dias[is.na(datos$confirmados_PDIA_14_dias)] <- 0
datos$confirmados_PDIA_7_dias[is.na(datos$confirmados_PDIA_7_dias)] <- 0
datos$tasa_PDIA_14_dias[is.na(datos$tasa_PDIA_14_dias)] <- 0
datos$total_confirmados[is.na(datos$total_confirmados)] <- 0
datos$curados[is.na(datos$curados)] <- 0
datos$fallecidos[is.na(datos$fallecidos)] <- 0

hab_municipio <- sqlQuery(odbc_con, "SELECT *
                                     FROM covid.dbo.POBLACION;")

datos <- datos %>% inner_join(hab_municipio) %>% 
  mutate(tasa_PDIA_7_dias = confirmados_PDIA_7_dias*100000/poblacion, activos = total_confirmados - fallecidos - curados) %>%
  inner_join(hospitales)


datos$distrito <- ifelse(datos$territorio %in% axarquia, "Axarquía", 
                         ifelse(datos$territorio %in% costadelsol, "Costa del Sol",
                                ifelse(datos$territorio %in% lavega, "La Vega",
                                       ifelse(datos$territorio %in% malagadistrito, "Málaga (distrito)",
                                              ifelse(datos$territorio %in% serrania, "Serranía", 
                                                     ifelse(datos$territorio %in% valledelguadalhorce, "Valle del Guadalhorce", "Málaga"))))))

datos <- datos %>% group_by(territorio) %>% mutate(casos_nuevos = confirmados_PDIA - lag(confirmados_PDIA),
                                                   fallecidos_nuevos = fallecidos - lag(fallecidos))
                                                   #casos_nuevos_ma = rollmean(casos_nuevos, 3, align = "right", fill = list(NA, NA, NA)),
                                                   #fallecidos_nuevos_ma = rollmean(fallecidos_nuevos, 5, align = "right", fill = list(NA, NA, NA, NA, NA))) 






# calculo porcentaje evolucion epidemia por dia
evolucion_temp <- datos %>% filter((territorio %in% c("Costa del Sol", "La Vega", "Málaga (distrito)", "Serranía", "Valle del Guadalhorce", "Axarquía", "Málaga")) == FALSE)
evolucion <- evolucion_temp %>% filter(confirmados_PDIA_14_dias == 0) %>% select(fecha) %>% group_by(fecha) %>% summarise(num_mun_0 = n()) 
evolucion <- evolucion_temp %>% filter(tasa_PDIA_14_dias >= 250) %>% select(fecha) %>% group_by(fecha) %>% summarise(num_mun_250 = n()) %>% inner_join(evolucion)
evolucion <- evolucion %>% mutate(porcentaje_num_mun_250 = round(num_mun_250 *100 /103, 2),
                                  porcentaje_num_mun_0 = round(num_mun_0 *100 /103, 2))




# tabla pivotante
 tablet_pivot <- serie_actualizada %>% 
   mutate(Mes = month(as.Date(fecha)),
          Año = year(as.Date(fecha))) %>% 
   group_by(Año, Mes) %>% 
   summarise(sum_fallecidos = sum(Fallecidos)) %>% ungroup() %>%
   mutate(order = row_number(),
          Year_Month = paste(Año, Mes, sep = "-"))

# tablet_pivot <- serie_actualizada %>% 
#   mutate(año_mes = zoo::as.yearmon(fecha)) %>% 
#   group_by(año_mes) %>% 
#   summarise(sum_fallecidos = sum(Fallecidos)) 




# VACUNAS
vacunas <- sqlQuery(odbc_con, "SELECT *
                               FROM covid.dbo.VACUNAS
                               ORDER BY fecha;")
 





# VACUNAS MALAGA
vacunas_malaga <- sqlQuery(odbc_con, "SELECT *
                                      FROM covid.dbo.VACUNAS_MALAGA;")



 
# guardamos CSV
write.csv(datos_mayores,".\\data\\datos_mayores.csv", row.names = FALSE, fileEncoding = "UTF-8")
write.csv(datos,".\\data\\datos.csv", row.names = FALSE, fileEncoding = "UTF-8")
write.csv(hospitales,".\\data\\hospitales.csv", row.names = FALSE, fileEncoding = "UTF-8")
write.csv(evolucion,".\\data\\evolucion.csv", row.names = FALSE, fileEncoding = "UTF-8")
write.csv(serie_actualizada,".\\data\\serie_actualizada.csv", row.names = FALSE, fileEncoding = "UTF-8")
write.csv(tablet_pivot,".\\data\\tablet_pivot.csv", row.names = FALSE, fileEncoding = "UTF-8")
write.csv(vacunas,".\\data\\vacunas.csv", row.names = FALSE, fileEncoding = "UTF-8")
write.csv(vacunas_malaga,".\\data\\vacunas_malaga.csv", row.names = FALSE, fileEncoding = "UTF-8")



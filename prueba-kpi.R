library(shiny)
library(dplyr)
library(ggplot2)
library(formattable)
library(mapproj)
library(foreign)
library(geojsonio)
library(broom)
library(cowplot)
library(reshape2)
library(readxl)
library(lubridate)
library(ggtext)
#library(extrafont)

# https://rinterface.com/
# http://www.bioinformatics.babraham.ac.uk/shiny/Intro_to_Shiny_course/examples/04.1_layouts/

# Cargamos los datos
datos <- read.csv("./data/datos.csv", encoding = "UTF-8")
datos_mayores <- read.csv("./data/datos_mayores.csv", encoding = "UTF-8")
hospitales <- read.csv("./data/hospitales.csv", encoding = "UTF-8")
evolucion <- read.csv("./data/evolucion.csv", encoding = "UTF-8")
piramide_edad <- read_excel("./data/piramide_edad.xlsx", range = "A1:M22")
serie_actualizada <- read.csv("./data/serie_actualizada.csv", encoding = "UTF-8")
tablet_pivot <- read.csv("./data/tablet_pivot.csv", encoding = "UTF-8")
vacunas <- read.csv("./data/vacunas.csv", encoding = "UTF-8")
vacunas_malaga <- read.csv("./data/vacunas_malaga.csv", encoding = "UTF-8")
vacunas_edad <- read_excel("./data/vacunas_edad.xlsx", sheet = "Hoja3")
impacto_edad_andalucia <- read_excel("./data/IMPACTO_EDADES.xls", sheet = "Hoja3")
impacto_edad_malaga <- read_excel("./data/IMPACTO_EDADES_MALAGA.xls", sheet = "Hoja2")



#vacunas_edad %>% group_by(fecha) %>% summarise(una_dosis = sum(una_dosis),
#                                               porc_una_dosis = round(sum(una_dosis)*100/8464411, 2),
#                                               dos_dosis = sum(dos_dosis),
#                                               porc_dos_dosis = round(sum(dos_dosis)*100/8464411, 2),
#                                               poblacion = 8464411)




  # vacunas
vacunas <- vacunas %>% mutate(porc_una_dosis = round((una_dosis)*100/poblacion,2),
                              porc_dos_dosis = round(dos_dosis*100/poblacion,2),
                              porc_total = 100) 

vacunas_foto <- vacunas %>% filter(fecha == max(fecha))

una_dosis <- vacunas_foto %>%
  select(fecha, porc_total, porc_una_dosis) %>%
  mutate(porc_total = porc_total - porc_una_dosis) %>%
  melt(id=c("fecha")) 

dos_dosis <- vacunas_foto %>%
  select(fecha, porc_total, porc_dos_dosis) %>%
  mutate(porc_total = porc_total - porc_dos_dosis) %>%
  melt(id=c("fecha")) 




# vacunas malaga
vacunas_malaga <- vacunas_malaga %>% mutate(porc_una_dosis = round((una_dosis)*100/poblacion,2),
                              porc_dos_dosis = round(dos_dosis*100/poblacion,2),
                              porc_total = 100) 

vacunas_malaga_foto <- vacunas_malaga %>% filter(fecha == max(fecha))

una_dosis_malaga <- vacunas_malaga_foto %>%
  select(fecha, porc_total, porc_una_dosis) %>%
  mutate(porc_total = porc_total - porc_una_dosis) %>%
  melt(id=c("fecha")) 

dos_dosis_malaga <- vacunas_malaga_foto %>%
  select(fecha, porc_total, porc_dos_dosis) %>%
  mutate(porc_total = porc_total - porc_dos_dosis) %>%
  melt(id=c("fecha")) 




  # tramos edad

impacto_edad_andalucia$fecha <- as.Date(impacto_edad_andalucia$fecha, format = "%d/%m/%Y")

impacto_edad_malaga$fecha <- as.Date(impacto_edad_malaga$fecha, format = "%d/%m/%Y")







  # piramide_edad
piramide_edad$Edad <- ordered(piramide_edad$Edad, levels = c("De 0 a 4 años", "De 5 a 9 años", "De 10 a 14 años", "De 15 a 19 años", "De 20 a 24 años", "De 25 a 29 años", "De 30 a 34 años", "De 35 a 39 años", "De 40 a 44 años", "De 45 a 49 años", "De 50 a 54 años", "De 55 a 59 años", "De 60 a 64 años", "De 65 a 69 años", "De 70 a 74 años", "De 75 a 79 años", "De 80 a 84 años", "De 85 a 89 años", "De 90 a 94 años", "De 95 a 99 años", "De 100 y más años"),
                              labels = c("De 0 a 4 años", "De 5 a 9 años", "De 10 a 14 años", "De 15 a 19 años", "De 20 a 24 años", "De 25 a 29 años", "De 30 a 34 años", "De 35 a 39 años", "De 40 a 44 años", "De 45 a 49 años", "De 50 a 54 años", "De 55 a 59 años", "De 60 a 64 años", "De 65 a 69 años", "De 70 a 74 años", "De 75 a 79 años", "De 80 a 84 años", "De 85 a 89 años", "De 90 a 94 años", "De 95 a 99 años", "De 100 y más años"))

piramide_edad <- piramide_edad %>% mutate(porc_hosp_edad = round(hosp*100/casos, 3),
                                          porc_uci_edad = round(uci*100/casos, 3),
                                          porc_fall_edad = round(fall*100/casos, 3),
                                          porc_casos = round(porc_casos, 3),
                                          porc_hosp = round(porc_hosp, 3),
                                          porc_uci = round(porc_uci, 3),
                                          porc_fall = round(porc_fall, 3))

piramide_edad_melt <- melt(piramide_edad, measure.vars = c("porc_casos", "porc_hosp", "porc_uci", "porc_fall"))
piramide_edad_melt$variable <- ordered(piramide_edad_melt$variable, levels = c("porc_casos", "porc_hosp", "porc_uci", "porc_fall") ,
                                       labels = c("Casos", "Hospitalizados", "UCI", "Fallecidos"))

piramide_edad_melt_1 <- melt(piramide_edad, measure.vars = c("porc_hosp_edad", "porc_uci_edad", "porc_fall_edad"))
piramide_edad_melt_1$variable <- ordered(piramide_edad_melt_1$variable, levels = c("porc_hosp_edad", "porc_uci_edad", "porc_fall_edad"),
                                         labels = c("Hospitalizados", "UCI", "Fallecidos"))






  # datos
datos$fecha <- as.Date(datos$fecha)
datos_mayores$fecha <- as.Date(datos_mayores$fecha)
hospitales$fecha <- as.Date(hospitales$fecha)
evolucion$fecha <- as.Date(evolucion$fecha)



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


# mapa

  # leemos el archivo GeoJSON
geoJSON <- geojson_read("municipios_malaga.geojson",  what = "sp")

  # lo convertimos a dataframe, indicando la variable en la que viene el nombre del municipio, esta será el id
dfJSON <- tidy(geoJSON, region = "NAMEUNIT") %>% select(long, lat, id)



# Pagina para consultar las restricciones por municipios
url <- a("https://www.mapacovid.es/", href="https://www.mapacovid.es/")





# ui <- fluidPage(
#   
#   # App title ----
#   titlePanel(strong("Evolución COVID-19 en Málaga")),
#   h4(paste0("Datos actualizados a ", max(datos$fecha))),
#   br(),
#   
#   # Sidebar layout with input and output definitions ----
#   sidebarLayout(
#     
#     # Sidebar to demonstrate various slider options ----
#     sidebarPanel(
#       
#       # Input: Simple date interval ----
#       sliderInput("date", "Fecha:",
#                   min = min(datos$fecha), max = max(datos$fecha),
#                   value = Sys.Date()),
#       
#       checkboxGroupInput("distritos", "Distritos:",
#                          c("Málaga" = "Málaga",
#                            "Axarquía" = "Axarquía",
#                            "Costa del Sol" = "Costa del Sol",
#                            "La Vega" = "La Vega",
#                            "Málaga (distrito)" = "Málaga (distrito)",
#                            "Valle del Guadalhorce" = "Valle del Guadalhorce",
#                            "Serranía" = "Serranía"), 
#                          selected = c("Málaga", "Axarquía", "Costa del Sol",
#                                       "La Vega", "Málaga (distrito)", "Valle del Guadalhorce", "Serranía")),
#       selectInput("select", "Seleccione un municipio, distrito o provincia:", 
#                   choices = sort(unique(as.character(datos$territorio))), 
#                   selected = sort(unique(as.character(datos$territorio)))[70])
#     ),
#     
#     mainPanel(
#       
#       tabsetPanel(type = "tabs",
#                   
#                   tabPanel("Resumen", 
#                            #br(), fluidRow(column(6,plotOutput(outputId="mapa1", width="400px",height="300px")),  
#                            #               column(6,plotOutput(outputId="mapa2", width="400px",height="300px"))), 
#                            plotOutput("mapa", width="800px", height = "400px"),
#                            formattableOutput("formattableexample", width="800px", height = "500px"), width="800px", height = "500px"),
#                   
#                   tabPanel("Hospitales", 
#                            br(), plotOutput("ingresos", width="800px", height = "400px"), br(), plotOutput("hospitalizados", width="800px", height = "400px"),
#                            br(), plotOutput("UCI", width="800px", height = "400px"), br(), plotOutput("Semanal", width="800px", height = "400px"), 
#                            "Activado el plan de contingencia para 4500 ingresos.", br(),
#                            paste0("*La provincia de Málaga contará con ", 2506+441, " camas, de las cuales,"),
#                            "2506 serán convencionales y 441 para UCI.", width="800px", height = "400px"),
#                   
#                   tabPanel("Municipios", 
#                            br(),formattableOutput("formattableexample2", width="800px", height = "400px"), 
#                            br(), plotOutput("casos_fallecidos", width="800px", height = "400px"), br(),
#                            plotOutput("activos_tasa14d", width="800px", height = "400px"),
#                            width="800px", height = "400px")
#       )
#       
#     )
#     
#   )
#   
# )



ui <- fluidPage(
  
  tags$head(includeHTML(("google-analytics.html"))), # conexión con google analytics: https://shiny.rstudio.com/articles/google-analytics.html
  includeCSS("styles.css"),
  
  tags$head(HTML("<title>COVID-19 Málaga</title>")),
  #tags$head(tags$link(rel = "shortcut icon", type = "image/x-icon", href = "imagen_web.ico")),
  tags$head(tags$link(rel="shortcut icon", href="favicon.png")),
  # App title ----
  titlePanel(title = span("Evolución COVID-19 en Málaga", style = "color: black; font-size: 28px; font-weight: 400;")),
  h4(paste0("     Datos actualizados a ", max(datos$fecha))),
  br(),
  
  tabsetPanel(
    tabPanel("Resumen", 
             sidebarLayout(
               sidebarPanel(
                 dateInput("date", "Selecciona una fecha:",
                             min = min(datos$fecha), max = max(datos$fecha),
                             value = max(datos$fecha),
                             weekstart = 1,
                             language = "es",
                             daysofweekdisabled = c(6,0),
                             datesdisabled = c("2020-10-21")),
                           
                             #daysofweekdisabled = c(7,0),
                             #datesdisabled = c("2020-10-12", "2020-10-21")),
                 
                 checkboxGroupInput("distritos", "Distritos:",
                                    c("Málaga" = "Málaga",
                                      "Axarquía" = "Axarquía",
                                      "Costa del Sol" = "Costa del Sol",
                                      "La Vega" = "La Vega",
                                      "Málaga (distrito)" = "Málaga (distrito)",
                                      "Valle del Guadalhorce" = "Valle del Guadalhorce",
                                      "Serranía" = "Serranía"), 
                                    selected = c("Málaga", "Axarquía", "Costa del Sol",
                                                 "La Vega", "Málaga (distrito)", "Valle del Guadalhorce", "Serranía"))
               ),
               mainPanel( 
                 tabsetPanel(type = "tabs",
                            tabPanel("Incidencia I", 
                                     plotOutput("mapa", width="800px", height = "400px"),
                                     formattableOutput("formattableexample", width="800px", height = "500px"), width="800px", height = "500px"),
                            
                            tabPanel("Incidencia II", br(),
                                     p("Sanidad estableció que superar una incidencia acumulada de 250, en los últimos 14 días por cada 100000 habitantes, suponía alcanzar el nivel de alerta 4 en este indicador.", style = "font-family: 'times'; font-si16pt"),
                                     p("Por otro lado, la Junta de Andalucía ha puesto las siguientes medidas: cierre de hostelería y ocio cuando la incidencia supere los 1000 casos y cierre del municipio cuando supere los 500 casos (por cada 100000 en los últimos 14 días).", style = "font-family: 'times'; font-si16pt"),
                                     uiOutput('mapacovidlink'),
                                     br(), plotOutput("evolucion1", width="800px", height = "400px"), 
                                     br(), selectInput("select_box", label = NULL,
                                                       choices = c("IA > 1000" = 1000, "IA > 500" = 500, "IA > 250" = 250), 
                                                       selected = 500, width = '110px'),
                                     plotOutput("evolucion_mun", width="800px", height = "400px"), 
                                     br(), plotOutput("evolucion2", width="800px", height = "400px"),
                                     width="800px", height = "400px"),
                            
                            tabPanel("Tramos de edad", 
                                     br(), plotOutput("edad3", width="800px", height = "400px"), 
                                     br(), plotOutput("edad4", width="800px", height = "400px"),
                                     br(), plotOutput("edad1", width="800px", height = "400px"),
                                     br(), plotOutput("edad2", width="800px", height = "400px"),
                                     width="800px", height = "400px"),
                            
                             tabPanel("Serie corregida", br(),
                                      p("Las siguientes gráficas muestran el nº de casos cada día por fecha de diagnóstico y el nº de fallecidos cada día por fecha de defunción. Debido a los retrasos (sobre todo en la fecha de defunción) el nº de registros para días anteriores puede variar.", style = "font-family: 'times'; font-si16pt"),
                                      br(), plotOutput("seriecorregida1", width="800px", height = "400px"), 
                                      br(), plotOutput("seriecorregida2", width="800px", height = "400px"),
                                      br(), plotOutput("fall_mes", width="800px", height = "400px"),
                                      width="800px", height = "400px")
                 )             
               )
             )
    ),
    
    tabPanel("Hospitales", 
             verticalLayout(
 
              
                 tabsetPanel(type = "tabs",
                             tabPanel("Ocupación", 
                                      br(), plotOutput("ingresos", width="800px", height = "400px"), br(), plotOutput("hospitalizados", width="800px", height = "400px"),
                                      br(), plotOutput("UCI", width="800px", height = "400px"), br(), plotOutput("Semanal", width="800px", height = "400px"), 
                                      "Activado el plan de contingencia para 4500 ingresos.", br(),
                                      paste0("*La provincia de Málaga contará con ", 2506+441, " camas, de las cuales,"),
                                      "2506 serán convencionales y 441 para UCI."),
                             tabPanel("Tabla", 
                                      br(), dataTableOutput("tabla_hospitalizados"), width="800px", height = "400px")
                 )
               
             )
    ),
    
    tabPanel("Municipios", 
             sidebarLayout(
               sidebarPanel(
                 selectInput("select", "Seleccione un municipio, distrito o provincia:", 
                             choices = sort(unique(as.character(datos$territorio))), 
                             selected = sort(unique(as.character(datos$territorio)))[70])
               ),
               mainPanel( 
                 br(),formattableOutput("formattableexample2", width="800px", height = "400px"), 
                 br(), plotOutput("casos_fallecidos", width="800px", height = "400px"), br(),
                 plotOutput("activos_tasa14d", width="800px", height = "400px")
               )
             )
    ),
    
    tabPanel("Distritos", 
             sidebarLayout(
               sidebarPanel(
                 selectInput("select1", "Seleccione un distrito:", 
                             choices = sort(c("Axarquía", "La Vega", "Costa del Sol", "Valle del Guadalhorce", "Málaga (distrito)", "Serranía")), 
                             selected = "Málaga (distrito)")
               ),
               mainPanel( 
                 tabsetPanel(type = "tabs",
                             tabPanel("1", 
                                      br(),formattableOutput("formattableexample3", width="800px", height = "400px"), 
                                      br(), plotOutput("heatmap", width="800px", height = "400px")),
                             tabPanel("2", 
                                      br(), plotOutput("distritos_tasa", width="800px", height = "418px"), br(),
                                      plotOutput("distritos_tasa_mayores", width="800px", height = "418px"))
                             
                 )             
               )
             )
    ),
    tabPanel("Vacunas", 
             verticalLayout(
                 tabsetPanel(type = "tabs",
                             tabPanel("Málaga", br(),plotOutput("vacunas_3", width="800px", height = "418px"), 
                                      br(), dataTableOutput("vacunas_4")
                                      ),
                             tabPanel("Andalucía", br(),plotOutput("vacunas_1", width="800px", height = "418px"), 
                                      br(), plotOutput("vacunas_5", width="800px", height = "418px"), br(), dataTableOutput("vacunas_2")
                                      )
                 )
             )
    )
  )
)




server <- function(input, output) {
  
  output$mapa <- renderPlot({
    
    # filtramos por fecha seleccionada, quitamos aquellos registros que no se refieren a municipos, 
    # unimos con el dataframe de localizacion y renombramos las dos variables a representar
    mapa1 <- datos %>% 
      filter(fecha == input$date & distrito %in% input$distritos & (territorio %in% c('Axarquía', 'La Vega', 'Costa del Sol', 'Valle del Guadalhorce', 'Serranía', 'Málaga', 'Málaga (distrito)')) == FALSE) %>% 
      left_join(., dfJSON, by=c("territorio"="id")) %>%
      rename(Municipio = territorio, IA = tasa_PDIA_14_dias)
    
    
    p1 <- ggplot() +
      geom_polygon(data = mapa1, aes(x = long, y = lat, fill = round(IA, 2), group = Municipio), color="white") +
      theme_void() + coord_map() + 
      labs(
        title = " Tasa de casos PDIA en los últimos 14 días",
        subtitle = paste0(" Por cada 100000 habitantes a fecha de ", input$date),
        caption = "Fuente: Informe COVID-19, Junta de Andalucía.  "
      ) +
      scale_fill_gradientn(colours=c("#e8f5b3", "#FFFCAB", "#ffc563", "#ed754f", "#AA4D50"), na.value = "#AA4D50",
                           breaks=c(0, 25, 50, 150, 250),
                           limits=c(0,250))+
      theme(
        plot.title = element_text(color="black", size=15, face="bold"),
        plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
        plot.caption = element_text(color = "black", size = 10, face="italic"),
        legend.title = element_blank(),
        legend.direction = "horizontal",
        legend.position = "bottom",
        legend.text=element_text(size=8, face = "bold"),
        legend.key.width = unit(1, "cm"),
        legend.key.height = unit(0.3, "cm")
      )
    
    
    mapa2 <- datos %>% 
      filter(fecha == input$date & distrito %in% input$distritos & (territorio %in% c('Axarquía', 'La Vega', 'Costa del Sol', 'Valle del Guadalhorce', 'Serranía', 'Málaga', 'Málaga (distrito)')) == FALSE) %>% 
      left_join(., dfJSON, by=c("territorio"="id")) %>%
      rename(Municipio = territorio, IA = tasa_PDIA_7_dias)
    
    
    p2 <- ggplot() +
      geom_polygon(data = mapa2, aes(x = long, y = lat, fill = round(IA, 2), group = Municipio), color="white") +
      theme_void() + coord_map() + 
      labs(
        title = " Tasa de casos PDIA en los últimos 7 días",
        subtitle = paste0(" Por cada 100000 habitantes a fecha de ", input$date),
        caption = "Fuente: Informe COVID-19, Junta de Andalucía.  "
      ) +
      scale_fill_gradientn(colours=c("#e8f5b3", "#FFFCAB", "#ffc563", "#ed754f", "#AA4D50"), na.value = "#AA4D50",
                           breaks=c(0, 10, 25, 75, 125),
                           limits=c(0,125))+
      theme(
        plot.title = element_text(color="black", size=15, face="bold"),
        plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
        plot.caption = element_text(color = "black", size = 10, face="italic"),
        legend.title = element_blank(),
        legend.direction = "horizontal",
        legend.position = "bottom",
        legend.text=element_text(size=8, face = "bold"),
        legend.key.width = unit(1, "cm"),
        legend.key.height = unit(0.3, "cm")
      )
    
    plot_grid(p1,p2, ncol = 2)
    
  })
  
  output$formattableexample <- renderFormattable({
    
    datos_mayores_foto <- datos_mayores %>% filter(fecha == input$date)
    
    v_malaga_14 <- datos_mayores_foto[1,6]
    v_malaga_7 <- datos_mayores_foto[1,7]
    
    v_lavega_14 <- datos_mayores_foto[2,6]
    v_lavega_7 <- datos_mayores_foto[2,7]
    
    v_axarquia_14 <- datos_mayores_foto[3,6]
    v_axarquia_7 <- datos_mayores_foto[3,7]
    
    v_valledelguadalhorce_14 <- datos_mayores_foto[4,6]
    v_valledelguadalhorce_7 <- datos_mayores_foto[4,7]
    
    v_costadelsol_14 <- datos_mayores_foto[5,6]
    v_costadelsol_7 <- datos_mayores_foto[5,7]
    
    v_malagadistrito_14 <- datos_mayores_foto[6,6]
    v_malagadistrito_7 <- datos_mayores_foto[6,7]
    
    v_serrania_14 <- datos_mayores_foto[7,6]
    v_serrania_7 <- datos_mayores_foto[7,7]
    
    
    situacion_actual <- datos %>% filter(fecha == input$date & distrito %in% input$distritos) %>% select(territorio, distrito, tasa_PDIA_14_dias, tasa_PDIA_7_dias, ocupacion_hospitalizados, ocupacion_UCI) %>%
      mutate(tasa_PDIA_14_dias_mayores = 0, tasa_PDIA_7_dias_mayores = 0) %>% 
      select(territorio, distrito, tasa_PDIA_14_dias, tasa_PDIA_7_dias, tasa_PDIA_14_dias_mayores, tasa_PDIA_7_dias_mayores, ocupacion_hospitalizados, ocupacion_UCI)
    
    
    situacion_actual$tasa_PDIA_14_dias_mayores <- ifelse(situacion_actual$territorio == "Málaga", v_malaga_14, situacion_actual$tasa_PDIA_14_dias_mayores)
    situacion_actual$tasa_PDIA_14_dias_mayores <- ifelse(situacion_actual$territorio %in% lavega, v_lavega_14, situacion_actual$tasa_PDIA_14_dias_mayores)
    situacion_actual$tasa_PDIA_14_dias_mayores <- ifelse(situacion_actual$territorio %in% axarquia, v_axarquia_14, situacion_actual$tasa_PDIA_14_dias_mayores)
    situacion_actual$tasa_PDIA_14_dias_mayores <- ifelse(situacion_actual$territorio %in% valledelguadalhorce, v_valledelguadalhorce_14, situacion_actual$tasa_PDIA_14_dias_mayores)
    situacion_actual$tasa_PDIA_14_dias_mayores <- ifelse(situacion_actual$territorio %in% costadelsol, v_costadelsol_14, situacion_actual$tasa_PDIA_14_dias_mayores)
    situacion_actual$tasa_PDIA_14_dias_mayores <- ifelse(situacion_actual$territorio %in% malagadistrito, v_malagadistrito_14, situacion_actual$tasa_PDIA_14_dias_mayores)
    situacion_actual$tasa_PDIA_14_dias_mayores <- ifelse(situacion_actual$territorio %in% serrania, v_serrania_14, situacion_actual$tasa_PDIA_14_dias_mayores)
    
    
    situacion_actual$tasa_PDIA_7_dias_mayores <- ifelse(situacion_actual$territorio == "Málaga", v_malaga_7, situacion_actual$tasa_PDIA_7_dias_mayores)
    situacion_actual$tasa_PDIA_7_dias_mayores <- ifelse(situacion_actual$territorio %in% lavega, v_lavega_7, situacion_actual$tasa_PDIA_7_dias_mayores)
    situacion_actual$tasa_PDIA_7_dias_mayores <- ifelse(situacion_actual$territorio %in% axarquia, v_axarquia_7, situacion_actual$tasa_PDIA_7_dias_mayores)
    situacion_actual$tasa_PDIA_7_dias_mayores <- ifelse(situacion_actual$territorio %in% valledelguadalhorce, v_valledelguadalhorce_7, situacion_actual$tasa_PDIA_7_dias_mayores)
    situacion_actual$tasa_PDIA_7_dias_mayores <- ifelse(situacion_actual$territorio %in% costadelsol, v_costadelsol_7, situacion_actual$tasa_PDIA_7_dias_mayores)
    situacion_actual$tasa_PDIA_7_dias_mayores <- ifelse(situacion_actual$territorio %in% malagadistrito, v_malagadistrito_7, situacion_actual$tasa_PDIA_7_dias_mayores)
    situacion_actual$tasa_PDIA_7_dias_mayores <- ifelse(situacion_actual$territorio %in% serrania, v_serrania_7, situacion_actual$tasa_PDIA_7_dias_mayores)
    
    
    
    
    my_format_1 <- formatter("span", style = x ~ ifelse(situacion_actual$tasa_PDIA_14_dias<=25, "padding: 4px; border-radius: 10px; background: #e8f5b3",
                                                        ifelse(situacion_actual$tasa_PDIA_14_dias>25 & situacion_actual$tasa_PDIA_14_dias<=50, "padding: 4px; border-radius: 10px; background: #FFFCAB",
                                                               ifelse(situacion_actual$tasa_PDIA_14_dias>50 & situacion_actual$tasa_PDIA_14_dias<=150, "padding: 4px; border-radius: 10px; background: #ffc563",
                                                                      ifelse(situacion_actual$tasa_PDIA_14_dias>150 & situacion_actual$tasa_PDIA_14_dias<=250, "padding: 4px; border-radius: 10px; background: #ed754f", "padding: 4px; border-radius: 10px; background: #AA4D50")))))
    
    my_format_2 <- formatter("span", style = x ~ ifelse(situacion_actual$tasa_PDIA_7_dias<=10, "padding: 4px; border-radius: 10px; background: #e8f5b3",
                                                        ifelse(situacion_actual$tasa_PDIA_7_dias>10 & situacion_actual$tasa_PDIA_7_dias<=25, "padding: 4px; border-radius: 10px; background: #FFFCAB",
                                                               ifelse(situacion_actual$tasa_PDIA_7_dias>25 & situacion_actual$tasa_PDIA_7_dias<=75, "padding: 4px; border-radius: 10px; background: #ffc563",
                                                                      ifelse(situacion_actual$tasa_PDIA_7_dias>75 & situacion_actual$tasa_PDIA_7_dias<=125, "padding: 4px; border-radius: 10px; background: #ed754f", "padding: 4px; border-radius: 10px; background: #AA4D50")))))
    
    my_format_3 <- formatter("span", style = x ~ ifelse(situacion_actual$tasa_PDIA_14_dias_mayores<=20, "padding: 4px; border-radius: 10px; background: #e8f5b3",
                                                        ifelse(situacion_actual$tasa_PDIA_14_dias_mayores>20 & situacion_actual$tasa_PDIA_14_dias_mayores<=50, "padding: 4px; border-radius: 10px; background: #FFFCAB",
                                                               ifelse(situacion_actual$tasa_PDIA_14_dias_mayores>50 & situacion_actual$tasa_PDIA_14_dias_mayores<=100, "padding: 4px; border-radius: 10px; background: #ffc563",
                                                                      ifelse(situacion_actual$tasa_PDIA_14_dias_mayores>100 & situacion_actual$tasa_PDIA_14_dias_mayores<=150, "padding: 4px; border-radius: 10px; background: #ed754f", "padding: 4px; border-radius: 10px; background: #AA4D50")))))
    
    my_format_4 <- formatter("span", style = x ~ ifelse(situacion_actual$tasa_PDIA_7_dias_mayores<=10, "padding: 4px; border-radius: 10px; background: #e8f5b3",
                                                        ifelse(situacion_actual$tasa_PDIA_7_dias_mayores>10 & situacion_actual$tasa_PDIA_7_dias_mayores<=25, "padding: 4px; border-radius: 10px; background: #FFFCAB",
                                                               ifelse(situacion_actual$tasa_PDIA_7_dias_mayores>25 & situacion_actual$tasa_PDIA_7_dias_mayores<=50, "padding: 4px; border-radius: 10px; background: #ffc563",
                                                                      ifelse(situacion_actual$tasa_PDIA_7_dias_mayores>50 & situacion_actual$tasa_PDIA_7_dias_mayores<=75, "padding: 4px; border-radius: 10px; background: #ed754f", "padding: 4px; border-radius: 10px; background: #AA4D50")))))
    
    my_format_5 <- formatter("span", style = x ~ ifelse(situacion_actual$ocupacion_hospitalizados<=2, "padding: 4px; border-radius: 10px; background: #e8f5b3",
                                                        ifelse(situacion_actual$ocupacion_hospitalizados>2 & situacion_actual$ocupacion_hospitalizados<=5, "padding: 4px; border-radius: 10px; background: #FFFCAB",
                                                               ifelse(situacion_actual$ocupacion_hospitalizados>5 & situacion_actual$ocupacion_hospitalizados<=10, "padding: 4px; border-radius: 10px; background: #ffc563",
                                                                      ifelse(situacion_actual$ocupacion_hospitalizados>10 & situacion_actual$ocupacion_hospitalizados<=15, "padding: 4px; border-radius: 10px; background: #ed754f", "padding: 4px; border-radius: 10px; background: #AA4D50")))))
    
    my_format_6 <- formatter("span", style = x ~ ifelse(situacion_actual$ocupacion_UCI<=5, "padding: 4px; border-radius: 10px; background: #e8f5b3",
                                                        ifelse(situacion_actual$ocupacion_UCI>5 & situacion_actual$ocupacion_UCI<=10, "padding: 4px; border-radius: 10px; background: #FFFCAB",
                                                               ifelse(situacion_actual$ocupacion_UCI>10 & situacion_actual$ocupacion_UCI<=15, "padding: 4px; border-radius: 10px; background: #ffc563",
                                                                      ifelse(situacion_actual$ocupacion_UCI>15 & situacion_actual$ocupacion_UCI<=25, "padding: 4px; border-radius: 10px; background: #ed754f", "padding: 4px; border-radius: 10px; background: #AA4D50")))))
    
    
    formattable(situacion_actual, col.names = c("Municipio", "Distrito", "IA 14 días", "IA 7 días", "IA 14 días (> 65 años)", "IA 7 días (> 65 años)", "% hospitalización", "% UCI"), list(
      territorio = formatter("span", style = ~ style(color = "black",font.weight = "bold")),
      distrito = formatter("span", style = ~ style(color = "grey",font.weight = "bold")),
      area(col = 3) ~ my_format_1,
      area(col = 4) ~ my_format_2,
      area(col = 5) ~ my_format_3,
      area(col = 6) ~ my_format_4,
      area(col = 7) ~ my_format_5,
      area(col = 8) ~ my_format_6
    ))
    
  })
  
  output$mapacovidlink <- renderUI({
    
    
    tagList("Consulta las restricciones por municipios en:", url)
      
  })
  
  output$evolucion1 <- renderPlot({
    
    ggplot(evolucion, aes(fecha, porcentaje_num_mun_250)) + 
      geom_line(size = 1, color = "#8a61ad") + theme_classic() +
      scale_y_continuous(name = NULL, limits = c(0,100)) + scale_x_date(name = NULL) +
      labs(title = " % de municipios con IA > 250",
           subtitle = " A partir del 6 de Octubre",
           caption = "Fuente: Informe COVID-19, Junta de Andalucía.  ") +
      theme(
        plot.title = element_text(color="black", size=15, face="bold"),
        plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
        plot.caption = element_text(color = "black", size = 10, face="italic"),
        panel.grid.major = element_line(size = 0.5, linetype = 'solid',
                                        colour = "grey"), 
        panel.grid.minor = element_line(size = 0.25, linetype = 'solid',
                                        colour = "grey")) +  
      geom_label(data = evolucion[seq(1,dim(evolucion)[1], by = 4),], 
                 aes(label = porcentaje_num_mun_250), 
                 x = evolucion[seq(1,dim(evolucion)[1], by = 4),]$fecha-0.5, 
                 y = evolucion[seq(1,dim(evolucion)[1], by = 4),]$porcentaje_num_mun_250+4,
                 color = "black",
                 size = 3.5,
                 fontface = "bold")
    
  })
  
  output$evolucion_mun <- renderPlot({
    
    foto <- datos %>% select(fecha, territorio, poblacion, tasa_PDIA_14_dias) %>% filter(fecha == input$date & (tasa_PDIA_14_dias >= as.numeric(input$select_box)) & (territorio %in% c("Costa del Sol", "La Vega", "Málaga (distrito)", "Serranía", "Valle del Guadalhorce", "Axarquía", "Málaga")) == FALSE)
    
    ggplot(foto, aes(x = reorder(territorio, -tasa_PDIA_14_dias), y = tasa_PDIA_14_dias, width = 0.7)) +
      geom_bar(fill = ifelse(foto$poblacion >= 10000, "#8a61ad", "#e1cef1"), stat = "identity") + 
      theme_classic() +
      scale_y_continuous(name = NULL, limits = c(0, max(foto$tasa_PDIA_14_dias)*1.15)) + scale_x_discrete(name = NULL) +
      labs(title = paste0(" Municipios con IA > ", input$select_box),
           subtitle = paste0(" Para el día ", input$date),
           caption = "Fuente: Informe COVID-19, Junta de Andalucía.  ") +
      theme(
        plot.title = element_text(color="black", size=15, face="bold"),
        plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
        plot.caption = element_text(color = "black", size = 10, face="italic"),
        panel.grid.minor = element_line(size = 0.5, linetype = 'solid',
                                        colour = "grey"),
        axis.text.x = element_text(angle = 70, hjust = 1))  +
      geom_text(aes(label=round(tasa_PDIA_14_dias, 0)), 
                position=position_dodge(width=0.7), 
                angle = 90,
                vjust = 0.5,
                hjust = -0.4,
                fontface = "plain",
                size = 4)
    
  })
  
  output$evolucion2 <- renderPlot({
    
    ggplot(evolucion, aes(fecha, porcentaje_num_mun_0)) + 
      geom_line(size = 1, color = "#8a61ad") + theme_classic() +
      scale_y_continuous(name = NULL, limits = c(0,100)) + scale_x_date(name = NULL) +
      labs(title = " % de municipios sin casos en los últ. 14d.",
           subtitle = " A partir del 6 de Octubre",
           caption = "Fuente: Informe COVID-19, Junta de Andalucía.  ") +
      theme(
        plot.title = element_text(color="black", size=15, face="bold"),
        plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
        plot.caption = element_text(color = "black", size = 10, face="italic"),
        panel.grid.major = element_line(size = 0.5, linetype = 'solid',
                                        colour = "grey"), 
        panel.grid.minor = element_line(size = 0.25, linetype = 'solid',
                                        colour = "grey")) +  
      geom_label(data = evolucion[seq(1,dim(evolucion)[1], by = 4),], 
                 aes(label = porcentaje_num_mun_0), 
                 x = evolucion[seq(1,dim(evolucion)[1], by = 4),]$fecha-0.5, 
                 y = evolucion[seq(1,dim(evolucion)[1], by = 4),]$porcentaje_num_mun_0+4,
                 color = "black",
                 size = 3.5,
                 fontface = "bold")
  })
  
  output$edad1 <- renderPlot({
    
    ggplot(piramide_edad_melt, aes(x = Edad, y = value, fill = variable, label = paste0(value, ' %'))) +
      geom_col() + theme_bw() + scale_y_continuous(name = "", labels = function(b) { paste0(round(b, 0), "%")}, limits = range(0,30)) +
      scale_x_discrete(name = "") + 
      scale_fill_manual(name="", 
                        values = c("Casos"="#ffc563", 
                                   "Hospitalizados"="#e1cef1", 
                                   "UCI"="#8a61ad", 
                                   "Fallecidos"="#915A5A")) +
      facet_grid(. ~ variable, scales = "free_y") + coord_flip() +
      geom_text(position = position_dodge(width = .9),    # move to center of bars
                vjust = 0.25,    # nudge above top of bar
                hjust = -0.2,
                size = 2.8) +
      labs(title = " Distribución de casos/hospitalizacion/UCI/fallecidos por tramo de edad",
           subtitle = " Actualizado a fecha de 31/12/2020. Datos de Andalucía.",
           caption = "Fuente: Informe COVID-19 en Andalucía") +
      theme(
        plot.title = element_text(color="black", size=15, face="bold"),
        plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
        axis.title.y = element_text(color="black", size=10, face="italic"),
        plot.caption = element_text(color = "black", size = 10, face="italic"),
        axis.text.x = element_text(angle = 45, vjust = 1, hjust=1),
        strip.background = element_rect(color="black", fill="white", size=1, linetype="solid"), legend.position = "none")
    
  })
  
  output$edad2 <- renderPlot({
    
    ggplot(piramide_edad_melt_1, aes(x = Edad, y = value, fill = variable, label = paste0(value, ' %'))) + 
      geom_col() + theme_bw() + 
      scale_y_continuous(name = "", labels = function(b) { paste0(round(b, 0), "%")}, limits = range(0, 50)) +
      scale_x_discrete(name = "") + scale_fill_manual(name="", 
                                                      values = c("Hospitalizados"="#e1cef1",
                                                                 "UCI"="#8a61ad", 
                                                                 "Fallecidos"="#915A5A")) +
      facet_grid(. ~ variable, scales = "free_y") + 
      coord_flip() +
      geom_text(position = position_dodge(width = .9),    # move to center of bars
                vjust = 0.25,    # nudge above top of bar
                hjust = -0.2,
                size = 2.8) +
      labs(title = " Porcentaje de ingresos y fallecidos en cada tramo de edad",
           subtitle = " Actualizado a fecha de 31/12/2020. Datos de Andalucía.",
           caption = "Fuente: Informe COVID-19 en Andalucía") +
      theme(
        plot.title = element_text(color="black", size=15, face="bold"),
        plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
        axis.title.y = element_text(color="black", size=10, face="italic"),
        plot.caption = element_text(color = "black", size = 10, face="italic"),
        axis.text.x = element_text(angle = 45, vjust = 1, hjust=1),
        legend.position = "none",
        strip.background = element_rect(color="black", fill="white", size=1, linetype="solid"))
    
  })
  
  output$edad3 <- renderPlot({
    
    ggplot(impacto_edad_andalucia %>% select(-orden, -`Mayores de 25 años`) %>% filter(fecha >= "2020-12-15") %>% melt(id.vars= "fecha"), aes(fecha, value, colour = variable)) +
      geom_line(size = 1.25) + theme_classic() + scale_y_continuous(name = NULL) + scale_x_date(name = NULL) +
      scale_color_brewer(palette = "Spectral") +
      labs(title = " Incidencia acumulada por tramos de edad en Andalucía",
           subtitle = paste0(" A partir del 15 de diciembre. Actualizado el día: ", max(as.Date(impacto_edad_andalucia$fecha)), "."),
           caption = "Fuente: Informe COVID-19, Junta de Andalucía.  ") +
      theme(
        plot.title = element_text(color="black", size=15, face="bold"),
        plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
        plot.caption = element_text(color = "black", size = 10, face="italic"),
        legend.title = element_blank(),
        panel.grid.major = element_line(size = 0.5, linetype = 'solid',
                                        colour = "grey"), 
        panel.grid.minor = element_line(size = 0.25, linetype = 'solid',
                                        colour = "grey")) +
      geom_hline(yintercept = 250, color = "black", size = 0.8, linetype = "dashed")
    
    
  })
  
  output$edad4 <- renderPlot({
    
    ggplot(impacto_edad_malaga %>% select(-orden) %>% filter(fecha >= "2020-12-15") %>% melt(id.vars= "fecha"), aes(fecha, value, colour = variable)) +
      geom_line(size = 1.25) + theme_classic() + scale_y_continuous(name = NULL) + scale_x_date(name = NULL) +
      scale_color_brewer(palette = "Spectral") +
      labs(title = " Incidencia acumulada por tramos de edad en Málaga",
           subtitle = paste0(" A partir del 15 de diciembre. Actualizado el día: ", max(as.Date(impacto_edad_malaga$fecha)), "."),
           caption = "Fuente: Informe COVID-19, Junta de Andalucía.  ") +
      theme(
        plot.title = element_text(color="black", size=15, face="bold"),
        plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
        plot.caption = element_text(color = "black", size = 10, face="italic"),
        legend.title = element_blank(),
        panel.grid.major = element_line(size = 0.5, linetype = 'solid',
                                        colour = "grey"), 
        panel.grid.minor = element_line(size = 0.25, linetype = 'solid',
                                        colour = "grey")) +
      geom_hline(yintercept = 250, color = "black", size = 0.8, linetype = "dashed")
    
  })
  
  output$seriecorregida1 <- renderPlot({
    
    ggplot(serie_actualizada, aes(as.Date(fecha), Confirmados_PDIA, group = 1)) + geom_line(size = 1, color = "#ffc563") +
      geom_segment(aes(x = as.Date("2020-02-15"), y = 1980, xend = as.Date("2020-05-10"), yend = 1980), color = "grey50", size = 1.25) +
      geom_segment(aes(x = as.Date("2020-05-11"), y = 1980, xend = today() + 15, yend = 1980), color = "grey20", size = 1.25) +
      geom_text(data = NULL, x = as.Date("2020-03-28"), y = 2050, label = "Periodo 1", size = 4.3, color = "grey50", fontface = "plain") +
      geom_text(data = NULL, x = as.Date("2020-05-11") + (today() - as.Date("2020-05-11"))/2, y = 2050, label = "Periodo 2", size = 4.3, color = "grey20", fontface = "plain") +
      scale_x_date(name = NULL) + scale_y_continuous(name = NULL, limits = c(0, 2100)) +
      theme_bw() +
      labs(title = "Serie corregida: positivos",
           subtitle = paste0("Actualizado a fecha de ", max(as.Date(serie_actualizada$fecha)),"."),
           caption = "Fuente: Informe COVID-19 en Andalucía") +
      theme(
        plot.title = element_text(color="black", size=15, face="bold"),
        plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
        axis.title.y = element_text(color="black", size=10, face="italic"),
        plot.caption = element_text(color = "black", size = 10, face="italic"),
        axis.text.x = element_text(angle = 45, vjust = 1, hjust=1),
        strip.background = element_rect(color="black", fill="white", size=1, linetype="solid"), legend.position = "none")
      
    
  })
  
  output$seriecorregida2 <- renderPlot({
    
    ggplot(serie_actualizada, aes(as.Date(fecha), Fallecidos, group = 1)) + geom_area(fill = "#915A5A") +
      scale_x_date(name = NULL) + scale_y_continuous(name = NULL) +
      theme_bw() +
      labs(title = "Serie corregida: fallecidos",
           subtitle = paste0("Actualizado a fecha de ", max(as.Date(serie_actualizada$fecha)),"."),
           caption = "Fuente: Informe COVID-19 en Andalucía") +
      theme(
        plot.title = element_text(color="black", size=15, face="bold"),
        plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
        axis.title.y = element_text(color="black", size=10, face="italic"),
        plot.caption = element_text(color = "black", size = 10, face="italic"),
        strip.background = element_rect(color="black", fill="white", size=1, linetype="solid"), legend.position = "none")
    
  })
  
  output$fall_mes <- renderPlot({
    
    ggplot(tablet_pivot, aes(x=as.factor(order), y=sum_fallecidos, label = sum_fallecidos)) + geom_col(fill = "#915A5A") + 
      scale_y_continuous(name = NULL, limits = range(0,550)) + scale_x_discrete(name = NULL, labels = tablet_pivot$Year_Month) +
      theme_bw() + 
      geom_text(position = position_dodge(width = .9),    # move to center of bars
                vjust = -0.5,    # nudge above top of bar
                hjust = 0.5,
                size = 3.5) +
      labs(title = "Fallecidos acumulados por meses",
           subtitle = paste0("Actualizado a fecha de ", max(as.Date(serie_actualizada$fecha)),"."),
           caption = "Fuente: Informe COVID-19 en Andalucía") +
      theme(
        plot.title = element_text(color="black", size=15, face="bold"),
        plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
        axis.title.y = element_text(color="black", size=10, face="italic"),
        plot.caption = element_text(color = "black", size = 10, face="italic"),
        axis.text.x = element_text(angle = 45, vjust = 1, hjust=1),
        strip.background = element_rect(color="black", fill="white", size=1, linetype="solid"), legend.position = "none")
    
  })
  
  output$ingresos <- renderPlot({
    ggplot(mapping = aes(x, y)) +
      geom_bar(data = data.frame(x = hospitales$fecha, y = hospitales$total),width = 0.7, stat = "identity", fill = "#e1cef1") +
      geom_bar(data = data.frame(x = hospitales$fecha, y = hospitales$UCI), aes(color="#B56EE8"), width = 0.7, stat = "identity", fill = "#8a61ad") +
      theme_classic() + scale_y_continuous(expand = c(0, 0)) +  xlab(NULL) + ylab("Ingresados") +
      labs(title = " Evolución del número de personas ingresadas",
           subtitle = " A partir del 1 de Julio",
           caption = "Fuente: Comunicado COVID, Junta de Andalucía.  ") +
      theme(
        plot.title = element_text(color="black", size=15, face="bold"),
        plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
        axis.title.y = element_text(color="black", size=10, face="italic"),
        plot.caption = element_text(color = "black", size = 10, face="italic"),
        legend.position = c(0.8, 0.99),
        legend.justification = c("right", "top"),
        legend.key.size = unit(0.4,"line"),
        legend.background = element_rect(fill="white", 
                                         size=0.1, linetype=NULL),
        panel.grid.major = element_line(size = 0.5, linetype = 'solid',
                                        colour = "grey"), 
        panel.grid.minor = element_line(size = 0.25, linetype = 'solid',
                                        colour = "grey"))  + 
      scale_color_manual(NULL, values="#B56EE8", labels="UCI") 
    
  })
  
  output$hospitalizados <- renderPlot({
    ggplot(hospitales, aes(fecha)) + 
      geom_line(aes(y = ocupacion_hospitalizados, color = "Actuales"), size = 1.7) +
      geom_line(aes(y = ocupacion_hospitalizados_anterior, color = "Anteriores"), size = 1.2, linetype="dashed") + theme_classic() +
      scale_y_continuous(name = NULL,limits=c(0,50)) +  xlab(NULL) + 
      scale_color_manual(name = "Camas", 
                         values = c("Actuales" = "#e1cef1", "Anteriores" = "grey")) +
      labs(title = " Evolución del porcentaje de hospitalizados por COVID-19",
           subtitle = " A partir del 1 de Julio",
           caption = "Fuente: Comunicado COVID, Junta de Andalucía.  ") +
      theme(
        plot.title = element_text(color="black", size=15, face="bold"),
        plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
        plot.caption = element_text(color = "black", size = 10, face="italic"),
        panel.grid.major = element_line(size = 0.5, linetype = 'solid',
                                        colour = "grey"), 
        panel.grid.minor = element_line(size = 0.25, linetype = 'solid',
                                        colour = "grey"))  +
      geom_hline(yintercept = 2, color = "#FFFCAB", size = 1.2, linetype = "dashed") +
      geom_hline(yintercept = 5, color = "#ffc563", size = 1.2, linetype = "dashed") +
      geom_hline(yintercept = 10, color = "#ed754f", size = 1.2, linetype = "dashed") +
      geom_hline(yintercept = 15, color = "#AA4D50", size = 1.2, linetype = "dashed")
  })
  
  output$UCI <- renderPlot({
    ggplot(hospitales, aes(fecha)) + 
      geom_line(aes(y = ocupacion_UCI, color = "Actuales"), size = 1.7) + 
      geom_line(aes(y = ocupacion_UCI_anterior, color = "Anteriores"), size = 1.2, linetype="dashed") + theme_classic() +
      scale_y_continuous(name = NULL,limits=c(0,50)) +  xlab(NULL) +
      scale_color_manual(name = "Camas", 
                         values = c("Actuales" = "#8a61ad", "Anteriores" = "grey")) +
      labs(title = " Evolución del porcentaje de hospitalizados en UCI por COVID-19",
           subtitle = " A partir del 1 de Julio",
           caption = "Fuente: Comunicado COVID, Junta de Andalucía.  ") +
      theme(
        plot.title = element_text(color="black", size=15, face="bold"),
        plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
        plot.caption = element_text(color = "black", size = 10, face="italic"),
        panel.grid.major = element_line(size = 0.5, linetype = 'solid',
                                        colour = "grey"), 
        panel.grid.minor = element_line(size = 0.25, linetype = 'solid',
                                        colour = "grey"))  +
      geom_hline(yintercept = 5, color = "#FFFCAB", size = 1.2, linetype = "dashed") +
      geom_hline(yintercept = 10, color = "#ffc563", size = 1.2, linetype = "dashed") +
      geom_hline(yintercept = 15, color = "#ed754f", size = 1.2, linetype = "dashed") +
      geom_hline(yintercept = 25, color = "#AA4D50", size = 1.2, linetype = "dashed")
  })
  
  output$Semanal <- renderPlot({
    ggplot(hospitales, aes(fecha, semanal)) + 
      geom_line(size = 1.3, color = "#e1cef1") + theme_minimal() +
      scale_y_continuous(name = NULL,limits=c(min(hospitales$semanal),max(hospitales$semanal))) +  xlab(NULL) +
      labs(title = " % de variación del nº total de ingresados por COVID-19 con respecto a la semana anterior",
           subtitle = " A partir del 1 de Julio",
           caption = "Fuente: Comunicado COVID, Junta de Andalucía.  ") +
      theme(
        plot.title = element_text(color="black", size=15, face="bold"),
        plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
        plot.caption = element_text(color = "black", size = 10, face="italic")) +
      geom_hline(yintercept = 0, color = "black", size = 0.8, linetype = "dashed")
  })
  
  output$tabla_hospitalizados <- renderDataTable({
    
    hospitales %>% 
      select(fecha, total, UCI, hospitalizados) %>% 
      rename(Fecha = fecha,
             Total = total,
             UCI = UCI,
             `Hospitalización convencional` = hospitalizados)
    
  })
  
  output$formattableexample2 <- renderFormattable({
    
    datos_mayores_foto <- datos_mayores %>% filter(fecha == input$date)
    
    v_malaga_14 <- datos_mayores_foto[1,6]
    v_malaga_7 <- datos_mayores_foto[1,7]
    
    v_lavega_14 <- datos_mayores_foto[2,6]
    v_lavega_7 <- datos_mayores_foto[2,7]
    
    v_axarquia_14 <- datos_mayores_foto[3,6]
    v_axarquia_7 <- datos_mayores_foto[3,7]
    
    v_valledelguadalhorce_14 <- datos_mayores_foto[4,6]
    v_valledelguadalhorce_7 <- datos_mayores_foto[4,7]
    
    v_costadelsol_14 <- datos_mayores_foto[5,6]
    v_costadelsol_7 <- datos_mayores_foto[5,7]
    
    v_malagadistrito_14 <- datos_mayores_foto[6,6]
    v_malagadistrito_7 <- datos_mayores_foto[6,7]
    
    v_serrania_14 <- datos_mayores_foto[7,6]
    v_serrania_7 <- datos_mayores_foto[7,7]
    
    
    situacion_actual <- datos %>% filter(fecha == max(fecha) & territorio == input$select) %>% select(territorio, distrito, tasa_PDIA_14_dias, tasa_PDIA_7_dias, ocupacion_hospitalizados, ocupacion_UCI) %>%
      mutate(tasa_PDIA_14_dias_mayores = 0, tasa_PDIA_7_dias_mayores = 0) %>% 
      select(territorio, distrito, tasa_PDIA_14_dias, tasa_PDIA_7_dias, tasa_PDIA_14_dias_mayores, tasa_PDIA_7_dias_mayores, ocupacion_hospitalizados, ocupacion_UCI)
    
    
    situacion_actual$tasa_PDIA_14_dias_mayores <- ifelse(situacion_actual$territorio == "Málaga", v_malaga_14, situacion_actual$tasa_PDIA_14_dias_mayores)
    situacion_actual$tasa_PDIA_14_dias_mayores <- ifelse(situacion_actual$territorio %in% lavega, v_lavega_14, situacion_actual$tasa_PDIA_14_dias_mayores)
    situacion_actual$tasa_PDIA_14_dias_mayores <- ifelse(situacion_actual$territorio %in% axarquia, v_axarquia_14, situacion_actual$tasa_PDIA_14_dias_mayores)
    situacion_actual$tasa_PDIA_14_dias_mayores <- ifelse(situacion_actual$territorio %in% valledelguadalhorce, v_valledelguadalhorce_14, situacion_actual$tasa_PDIA_14_dias_mayores)
    situacion_actual$tasa_PDIA_14_dias_mayores <- ifelse(situacion_actual$territorio %in% costadelsol, v_costadelsol_14, situacion_actual$tasa_PDIA_14_dias_mayores)
    situacion_actual$tasa_PDIA_14_dias_mayores <- ifelse(situacion_actual$territorio %in% malagadistrito, v_malagadistrito_14, situacion_actual$tasa_PDIA_14_dias_mayores)
    situacion_actual$tasa_PDIA_14_dias_mayores <- ifelse(situacion_actual$territorio %in% serrania, v_serrania_14, situacion_actual$tasa_PDIA_14_dias_mayores)
    
    
    situacion_actual$tasa_PDIA_7_dias_mayores <- ifelse(situacion_actual$territorio == "Málaga", v_malaga_7, situacion_actual$tasa_PDIA_7_dias_mayores)
    situacion_actual$tasa_PDIA_7_dias_mayores <- ifelse(situacion_actual$territorio %in% lavega, v_lavega_7, situacion_actual$tasa_PDIA_7_dias_mayores)
    situacion_actual$tasa_PDIA_7_dias_mayores <- ifelse(situacion_actual$territorio %in% axarquia, v_axarquia_7, situacion_actual$tasa_PDIA_7_dias_mayores)
    situacion_actual$tasa_PDIA_7_dias_mayores <- ifelse(situacion_actual$territorio %in% valledelguadalhorce, v_valledelguadalhorce_7, situacion_actual$tasa_PDIA_7_dias_mayores)
    situacion_actual$tasa_PDIA_7_dias_mayores <- ifelse(situacion_actual$territorio %in% costadelsol, v_costadelsol_7, situacion_actual$tasa_PDIA_7_dias_mayores)
    situacion_actual$tasa_PDIA_7_dias_mayores <- ifelse(situacion_actual$territorio %in% malagadistrito, v_malagadistrito_7, situacion_actual$tasa_PDIA_7_dias_mayores)
    situacion_actual$tasa_PDIA_7_dias_mayores <- ifelse(situacion_actual$territorio %in% serrania, v_serrania_7, situacion_actual$tasa_PDIA_7_dias_mayores)
    
    
    
    
    my_format_1 <- formatter("span", style = x ~ ifelse(situacion_actual$tasa_PDIA_14_dias<=25, "padding: 4px; border-radius: 10px; background: #e8f5b3",
                                                        ifelse(situacion_actual$tasa_PDIA_14_dias>25 & situacion_actual$tasa_PDIA_14_dias<=50, "padding: 4px; border-radius: 10px; background: #FFFCAB",
                                                               ifelse(situacion_actual$tasa_PDIA_14_dias>50 & situacion_actual$tasa_PDIA_14_dias<=150, "padding: 4px; border-radius: 10px; background: #ffc563",
                                                                      ifelse(situacion_actual$tasa_PDIA_14_dias>150 & situacion_actual$tasa_PDIA_14_dias<=250, "padding: 4px; border-radius: 10px; background: #ed754f", "padding: 4px; border-radius: 10px; background: #AA4D50")))))
    
    my_format_2 <- formatter("span", style = x ~ ifelse(situacion_actual$tasa_PDIA_7_dias<=10, "padding: 4px; border-radius: 10px; background: #e8f5b3",
                                                        ifelse(situacion_actual$tasa_PDIA_7_dias>10 & situacion_actual$tasa_PDIA_7_dias<=25, "padding: 4px; border-radius: 10px; background: #FFFCAB",
                                                               ifelse(situacion_actual$tasa_PDIA_7_dias>25 & situacion_actual$tasa_PDIA_7_dias<=75, "padding: 4px; border-radius: 10px; background: #ffc563",
                                                                      ifelse(situacion_actual$tasa_PDIA_7_dias>75 & situacion_actual$tasa_PDIA_7_dias<=125, "padding: 4px; border-radius: 10px; background: #ed754f", "padding: 4px; border-radius: 10px; background: #AA4D50")))))
    
    my_format_3 <- formatter("span", style = x ~ ifelse(situacion_actual$tasa_PDIA_14_dias_mayores<=20, "padding: 4px; border-radius: 10px; background: #e8f5b3",
                                                        ifelse(situacion_actual$tasa_PDIA_14_dias_mayores>20 & situacion_actual$tasa_PDIA_14_dias_mayores<=50, "padding: 4px; border-radius: 10px; background: #FFFCAB",
                                                               ifelse(situacion_actual$tasa_PDIA_14_dias_mayores>50 & situacion_actual$tasa_PDIA_14_dias_mayores<=100, "padding: 4px; border-radius: 10px; background: #ffc563",
                                                                      ifelse(situacion_actual$tasa_PDIA_14_dias_mayores>100 & situacion_actual$tasa_PDIA_14_dias_mayores<=150, "padding: 4px; border-radius: 10px; background: #ed754f", "padding: 4px; border-radius: 10px; background: #AA4D50")))))
    
    my_format_4 <- formatter("span", style = x ~ ifelse(situacion_actual$tasa_PDIA_7_dias_mayores<=10, "padding: 4px; border-radius: 10px; background: #e8f5b3",
                                                        ifelse(situacion_actual$tasa_PDIA_7_dias_mayores>10 & situacion_actual$tasa_PDIA_7_dias_mayores<=25, "padding: 4px; border-radius: 10px; background: #FFFCAB",
                                                               ifelse(situacion_actual$tasa_PDIA_7_dias_mayores>25 & situacion_actual$tasa_PDIA_7_dias_mayores<=50, "padding: 4px; border-radius: 10px; background: #ffc563",
                                                                      ifelse(situacion_actual$tasa_PDIA_7_dias_mayores>50 & situacion_actual$tasa_PDIA_7_dias_mayores<=75, "padding: 4px; border-radius: 10px; background: #ed754f", "padding: 4px; border-radius: 10px; background: #AA4D50")))))
    
    my_format_5 <- formatter("span", style = x ~ ifelse(situacion_actual$ocupacion_hospitalizados<=2, "padding: 4px; border-radius: 10px; background: #e8f5b3",
                                                        ifelse(situacion_actual$ocupacion_hospitalizados>2 & situacion_actual$ocupacion_hospitalizados<=5, "padding: 4px; border-radius: 10px; background: #FFFCAB",
                                                               ifelse(situacion_actual$ocupacion_hospitalizados>5 & situacion_actual$ocupacion_hospitalizados<=10, "padding: 4px; border-radius: 10px; background: #ffc563",
                                                                      ifelse(situacion_actual$ocupacion_hospitalizados>10 & situacion_actual$ocupacion_hospitalizados<=15, "padding: 4px; border-radius: 10px; background: #ed754f", "padding: 4px; border-radius: 10px; background: #AA4D50")))))
    
    my_format_6 <- formatter("span", style = x ~ ifelse(situacion_actual$ocupacion_UCI<=5, "padding: 4px; border-radius: 10px; background: #e8f5b3",
                                                        ifelse(situacion_actual$ocupacion_UCI>5 & situacion_actual$ocupacion_UCI<=10, "padding: 4px; border-radius: 10px; background: #FFFCAB",
                                                               ifelse(situacion_actual$ocupacion_UCI>10 & situacion_actual$ocupacion_UCI<=15, "padding: 4px; border-radius: 10px; background: #ffc563",
                                                                      ifelse(situacion_actual$ocupacion_UCI>15 & situacion_actual$ocupacion_UCI<=25, "padding: 4px; border-radius: 10px; background: #ed754f", "padding: 4px; border-radius: 10px; background: #AA4D50")))))
    
    
    formattable(situacion_actual, col.names = c("Municipio", "Distrito", "IA 14 días", "IA 7 días", "IA 14 días (> 65 años)", "IA 7 días (> 65 años)", "% hospitalización", "% UCI"), list(
      territorio = formatter("span", style = ~ style(color = "black",font.weight = "bold")),
      distrito = formatter("span", style = ~ style(color = "grey",font.weight = "bold")),
      area(col = 3) ~ my_format_1,
      area(col = 4) ~ my_format_2,
      area(col = 5) ~ my_format_3,
      area(col = 6) ~ my_format_4,
      area(col = 7) ~ my_format_5,
      area(col = 8) ~ my_format_6
    ))
    
  })
  
  output$casos_fallecidos <- renderPlot({
    
    p1 <- ggplot(datos %>% filter(territorio == input$select), aes(x = fecha, y = casos_nuevos, width = 0.7)) +
      geom_bar(fill = "#ffc563", stat = "identity") + 
      # geom_line(aes(fecha, casos_nuevos_ma), color = "#86CCE0", alpha = 0.8, size = 2.3) + 
      theme_classic() +
      scale_y_continuous(name = NULL, limits = c(min((datos %>% filter(territorio == input$select))$casos_nuevos),max((datos %>% filter(territorio == input$select))$casos_nuevos))) + scale_x_date(name = NULL) +
      labs(title = paste0("Casos reportados PDIA en ", input$select),
           subtitle = " A partir del 6 de Octubre.",
           caption = "Fuente: Informe COVID-19, Junta de Andalucía.  ") +
      theme(
        plot.title = element_text(color="black", size=15, face="bold"),
        plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
        plot.caption = element_text(color = "black", size = 10, face="italic"),
        panel.grid.major = element_line(size = 0.5, linetype = 'solid',
                                        colour = "grey"), 
        panel.grid.minor = element_line(size = 0.25, linetype = 'solid',
                                         colour = "grey"))  # +
      # geom_text(aes(label=casos_nuevos), 
      #           position=position_dodge(width=0.9), 
      #           vjust=-0.25,
      #           fontface = "bold",
      #           size = 2.5)
    
    p2 <- ggplot(datos %>% filter(territorio == input$select), aes(x = fecha, y = fallecidos_nuevos, width = 0.7)) +
      geom_bar(fill = "#915A5A", stat = "identity") +
      # geom_line(aes(fecha, fallecidos_nuevos_ma), color = "#86CCE0", alpha = 0.8, size = 2.3) +
      theme_classic() +
      scale_y_continuous(name = NULL, limits = c(min((datos %>% filter(territorio == input$select))$fallecidos_nuevos),max((datos %>% filter(territorio == input$select))$fallecidos_nuevos))) + scale_x_date(name = NULL) +
      labs(title = paste0(" Nº de defunciones notificadas en ", input$select),
           subtitle = " A partir del 6 de Octubre.",
           caption = "Fuente: Informe COVID-19, Junta de Andalucía.  ") +
      theme(
        plot.title = element_text(color="black", size=15, face="bold"),
        plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
        plot.caption = element_text(color = "black", size = 10, face="italic"),
        panel.grid.major = element_line(size = 0.5, linetype = 'solid',
                                        colour = "grey"), 
        panel.grid.minor = element_line(size = 0.25, linetype = 'solid',
                                        colour = "grey"))  #+
      # geom_text(aes(label=fallecidos_nuevos), 
      #           position=position_dodge(width=0.9), 
      #           vjust=-0.25,
      #           fontface = "bold",
      #           size = 2.5)
    
    plot_grid(p1,p2, ncol = 2)
    
  })
  
  output$activos_tasa14d <- renderPlot({
    
    p <- ggplot(datos %>% filter(territorio == input$select), aes(fecha, activos)) + 
      geom_line(size = 1.3, color = "#C8EB80") + theme_classic() +
      scale_y_continuous(name = NULL, limits = c(0,max((datos %>% filter(territorio == input$select))$activos)*1.1)) + scale_x_date(name = NULL) +
      labs(title = paste0(" Nº de casos activos en ", input$select),
           subtitle = " A partir del 6 de Octubre",
           caption = "Fuente: Informe COVID-19, Junta de Andalucía.  ") +
      theme(
        plot.title = element_text(color="black", size=15, face="bold"),
        plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
        plot.caption = element_text(color = "black", size = 10, face="italic"),
        panel.grid.major = element_line(size = 0.5, linetype = 'solid',
                                        colour = "grey"), 
        panel.grid.minor = element_line(size = 0.25, linetype = 'solid',
                                        colour = "grey"))  
    
    a <- datos %>% filter(territorio == input$select & fecha == max(fecha))
    
    q1 <- p + geom_label(data = a, 
                   aes(label = activos), 
                   x = a$fecha-0.6, 
                   y = a$activos*1.1,
                   color = "black",
                   size = 4,
                   fontface = "bold")
    
    
    p <- ggplot(datos %>% filter(territorio == input$select), aes(fecha, tasa_PDIA_14_dias)) + 
      geom_line(size = 1.3, color = "#6c5f5f") + theme_classic() +
      scale_y_continuous(name = NULL, limits = c(0,max((datos %>% filter(territorio == input$select))$tasa_PDIA_14_dias)*1.1)) + scale_x_date(name = NULL) +
      labs(title = paste0(" IA (14 d.) por cada 100000 hab. en ", input$select),
           subtitle = " A partir del 6 de Octubre",
           caption = "Fuente: Informe COVID-19, Junta de Andalucía.  .") +
      theme(
        plot.title = element_text(color="black", size=15, face="bold"),
        plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
        plot.caption = element_text(color = "black", size = 10, face="italic"),
        panel.grid.major = element_line(size = 0.5, linetype = 'solid',
                                        colour = "grey"), 
        panel.grid.minor = element_line(size = 0.25, linetype = 'solid',
                                        colour = "grey")) +
      geom_hline(yintercept = 25, color = "#FFFCAB", size = 1.2, linetype = "dashed") +
      geom_hline(yintercept = 50, color = "#ffc563", size = 1.2, linetype = "dashed") +
      geom_hline(yintercept = 150, color = "#ed754f", size = 1.2, linetype = "dashed") +
      geom_hline(yintercept = 250, color = "#AA4D50", size = 1.2, linetype = "dashed")
    
    a <- datos %>% filter(territorio == input$select & fecha == max(fecha))
    
    q2 <- p + geom_label(data = a, 
                   aes(label = round(tasa_PDIA_14_dias, 2)), 
                   x = a$fecha-0.6, 
                   y = a$tasa_PDIA_14_dias*1.4,
                   color = "black",
                   size = 4,
                   fontface = "bold")
    
    
    plot_grid(q1,q2, ncol = 2)
    
  })
  
  output$formattableexample3 <- renderFormattable({
    
    datos_mayores_foto <- datos_mayores %>% filter(fecha == input$date)
    
    v_malaga_14 <- datos_mayores_foto[1,6]
    v_malaga_7 <- datos_mayores_foto[1,7]
    
    v_lavega_14 <- datos_mayores_foto[2,6]
    v_lavega_7 <- datos_mayores_foto[2,7]
    
    v_axarquia_14 <- datos_mayores_foto[3,6]
    v_axarquia_7 <- datos_mayores_foto[3,7]
    
    v_valledelguadalhorce_14 <- datos_mayores_foto[4,6]
    v_valledelguadalhorce_7 <- datos_mayores_foto[4,7]
    
    v_costadelsol_14 <- datos_mayores_foto[5,6]
    v_costadelsol_7 <- datos_mayores_foto[5,7]
    
    v_malagadistrito_14 <- datos_mayores_foto[6,6]
    v_malagadistrito_7 <- datos_mayores_foto[6,7]
    
    v_serrania_14 <- datos_mayores_foto[7,6]
    v_serrania_7 <- datos_mayores_foto[7,7]
    
    
    situacion_actual <- datos %>% filter(fecha == max(fecha) & territorio == input$select1) %>% select(territorio, distrito, tasa_PDIA_14_dias, tasa_PDIA_7_dias, ocupacion_hospitalizados, ocupacion_UCI) %>%
      mutate(tasa_PDIA_14_dias_mayores = 0, tasa_PDIA_7_dias_mayores = 0) %>% 
      select(territorio, distrito, tasa_PDIA_14_dias, tasa_PDIA_7_dias, tasa_PDIA_14_dias_mayores, tasa_PDIA_7_dias_mayores, ocupacion_hospitalizados, ocupacion_UCI)
    
    
    situacion_actual$tasa_PDIA_14_dias_mayores <- ifelse(situacion_actual$territorio == "Málaga", v_malaga_14, situacion_actual$tasa_PDIA_14_dias_mayores)
    situacion_actual$tasa_PDIA_14_dias_mayores <- ifelse(situacion_actual$territorio %in% lavega, v_lavega_14, situacion_actual$tasa_PDIA_14_dias_mayores)
    situacion_actual$tasa_PDIA_14_dias_mayores <- ifelse(situacion_actual$territorio %in% axarquia, v_axarquia_14, situacion_actual$tasa_PDIA_14_dias_mayores)
    situacion_actual$tasa_PDIA_14_dias_mayores <- ifelse(situacion_actual$territorio %in% valledelguadalhorce, v_valledelguadalhorce_14, situacion_actual$tasa_PDIA_14_dias_mayores)
    situacion_actual$tasa_PDIA_14_dias_mayores <- ifelse(situacion_actual$territorio %in% costadelsol, v_costadelsol_14, situacion_actual$tasa_PDIA_14_dias_mayores)
    situacion_actual$tasa_PDIA_14_dias_mayores <- ifelse(situacion_actual$territorio %in% malagadistrito, v_malagadistrito_14, situacion_actual$tasa_PDIA_14_dias_mayores)
    situacion_actual$tasa_PDIA_14_dias_mayores <- ifelse(situacion_actual$territorio %in% serrania, v_serrania_14, situacion_actual$tasa_PDIA_14_dias_mayores)
    
    
    situacion_actual$tasa_PDIA_7_dias_mayores <- ifelse(situacion_actual$territorio == "Málaga", v_malaga_7, situacion_actual$tasa_PDIA_7_dias_mayores)
    situacion_actual$tasa_PDIA_7_dias_mayores <- ifelse(situacion_actual$territorio %in% lavega, v_lavega_7, situacion_actual$tasa_PDIA_7_dias_mayores)
    situacion_actual$tasa_PDIA_7_dias_mayores <- ifelse(situacion_actual$territorio %in% axarquia, v_axarquia_7, situacion_actual$tasa_PDIA_7_dias_mayores)
    situacion_actual$tasa_PDIA_7_dias_mayores <- ifelse(situacion_actual$territorio %in% valledelguadalhorce, v_valledelguadalhorce_7, situacion_actual$tasa_PDIA_7_dias_mayores)
    situacion_actual$tasa_PDIA_7_dias_mayores <- ifelse(situacion_actual$territorio %in% costadelsol, v_costadelsol_7, situacion_actual$tasa_PDIA_7_dias_mayores)
    situacion_actual$tasa_PDIA_7_dias_mayores <- ifelse(situacion_actual$territorio %in% malagadistrito, v_malagadistrito_7, situacion_actual$tasa_PDIA_7_dias_mayores)
    situacion_actual$tasa_PDIA_7_dias_mayores <- ifelse(situacion_actual$territorio %in% serrania, v_serrania_7, situacion_actual$tasa_PDIA_7_dias_mayores)
    
    
    
    
    my_format_1 <- formatter("span", style = x ~ ifelse(situacion_actual$tasa_PDIA_14_dias<=25, "padding: 4px; border-radius: 10px; background: #e8f5b3",
                                                        ifelse(situacion_actual$tasa_PDIA_14_dias>25 & situacion_actual$tasa_PDIA_14_dias<=50, "padding: 4px; border-radius: 10px; background: #FFFCAB",
                                                               ifelse(situacion_actual$tasa_PDIA_14_dias>50 & situacion_actual$tasa_PDIA_14_dias<=150, "padding: 4px; border-radius: 10px; background: #ffc563",
                                                                      ifelse(situacion_actual$tasa_PDIA_14_dias>150 & situacion_actual$tasa_PDIA_14_dias<=250, "padding: 4px; border-radius: 10px; background: #ed754f", "padding: 4px; border-radius: 10px; background: #AA4D50")))))
    
    my_format_2 <- formatter("span", style = x ~ ifelse(situacion_actual$tasa_PDIA_7_dias<=10, "padding: 4px; border-radius: 10px; background: #e8f5b3",
                                                        ifelse(situacion_actual$tasa_PDIA_7_dias>10 & situacion_actual$tasa_PDIA_7_dias<=25, "padding: 4px; border-radius: 10px; background: #FFFCAB",
                                                               ifelse(situacion_actual$tasa_PDIA_7_dias>25 & situacion_actual$tasa_PDIA_7_dias<=75, "padding: 4px; border-radius: 10px; background: #ffc563",
                                                                      ifelse(situacion_actual$tasa_PDIA_7_dias>75 & situacion_actual$tasa_PDIA_7_dias<=125, "padding: 4px; border-radius: 10px; background: #ed754f", "padding: 4px; border-radius: 10px; background: #AA4D50")))))
    
    my_format_3 <- formatter("span", style = x ~ ifelse(situacion_actual$tasa_PDIA_14_dias_mayores<=20, "padding: 4px; border-radius: 10px; background: #e8f5b3",
                                                        ifelse(situacion_actual$tasa_PDIA_14_dias_mayores>20 & situacion_actual$tasa_PDIA_14_dias_mayores<=50, "padding: 4px; border-radius: 10px; background: #FFFCAB",
                                                               ifelse(situacion_actual$tasa_PDIA_14_dias_mayores>50 & situacion_actual$tasa_PDIA_14_dias_mayores<=100, "padding: 4px; border-radius: 10px; background: #ffc563",
                                                                      ifelse(situacion_actual$tasa_PDIA_14_dias_mayores>100 & situacion_actual$tasa_PDIA_14_dias_mayores<=150, "padding: 4px; border-radius: 10px; background: #ed754f", "padding: 4px; border-radius: 10px; background: #AA4D50")))))
    
    my_format_4 <- formatter("span", style = x ~ ifelse(situacion_actual$tasa_PDIA_7_dias_mayores<=10, "padding: 4px; border-radius: 10px; background: #e8f5b3",
                                                        ifelse(situacion_actual$tasa_PDIA_7_dias_mayores>10 & situacion_actual$tasa_PDIA_7_dias_mayores<=25, "padding: 4px; border-radius: 10px; background: #FFFCAB",
                                                               ifelse(situacion_actual$tasa_PDIA_7_dias_mayores>25 & situacion_actual$tasa_PDIA_7_dias_mayores<=50, "padding: 4px; border-radius: 10px; background: #ffc563",
                                                                      ifelse(situacion_actual$tasa_PDIA_7_dias_mayores>50 & situacion_actual$tasa_PDIA_7_dias_mayores<=75, "padding: 4px; border-radius: 10px; background: #ed754f", "padding: 4px; border-radius: 10px; background: #AA4D50")))))
    
    my_format_5 <- formatter("span", style = x ~ ifelse(situacion_actual$ocupacion_hospitalizados<=2, "padding: 4px; border-radius: 10px; background: #e8f5b3",
                                                        ifelse(situacion_actual$ocupacion_hospitalizados>2 & situacion_actual$ocupacion_hospitalizados<=5, "padding: 4px; border-radius: 10px; background: #FFFCAB",
                                                               ifelse(situacion_actual$ocupacion_hospitalizados>5 & situacion_actual$ocupacion_hospitalizados<=10, "padding: 4px; border-radius: 10px; background: #ffc563",
                                                                      ifelse(situacion_actual$ocupacion_hospitalizados>10 & situacion_actual$ocupacion_hospitalizados<=15, "padding: 4px; border-radius: 10px; background: #ed754f", "padding: 4px; border-radius: 10px; background: #AA4D50")))))
    
    my_format_6 <- formatter("span", style = x ~ ifelse(situacion_actual$ocupacion_UCI<=5, "padding: 4px; border-radius: 10px; background: #e8f5b3",
                                                        ifelse(situacion_actual$ocupacion_UCI>5 & situacion_actual$ocupacion_UCI<=10, "padding: 4px; border-radius: 10px; background: #FFFCAB",
                                                               ifelse(situacion_actual$ocupacion_UCI>10 & situacion_actual$ocupacion_UCI<=15, "padding: 4px; border-radius: 10px; background: #ffc563",
                                                                      ifelse(situacion_actual$ocupacion_UCI>15 & situacion_actual$ocupacion_UCI<=25, "padding: 4px; border-radius: 10px; background: #ed754f", "padding: 4px; border-radius: 10px; background: #AA4D50")))))
    
    
    formattable(situacion_actual, col.names = c("Municipio", "Distrito", "IA 14 días", "IA 7 días", "IA 14 días (> 65 años)", "IA 7 días (> 65 años)", "% hospitalización", "% UCI"), list(
      territorio = formatter("span", style = ~ style(color = "black",font.weight = "bold")),
      distrito = formatter("span", style = ~ style(color = "grey",font.weight = "bold")),
      area(col = 3) ~ my_format_1,
      area(col = 4) ~ my_format_2,
      area(col = 5) ~ my_format_3,
      area(col = 6) ~ my_format_4,
      area(col = 7) ~ my_format_5,
      area(col = 8) ~ my_format_6
    ))
    
  })
  
  output$heatmap <- renderPlot({
    
    ggplot(datos %>% filter(distrito == input$select1 & territorio != input$select1), aes(fecha, territorio)) +
      geom_tile(aes(fill = tasa_PDIA_14_dias, width=1, height=1), color = "white") + theme_classic() +
      scale_fill_gradientn(colours=c("#e8f5b3", "#FFFCAB", "#ffc563", "#ed754f", "#AA4D50"), na.value = "#AA4D50",
                           breaks=c(0, 25, 50, 150, 250),
                           limits=c(0,250)) +
      ylab("Municipios") +
      scale_x_date(NULL) +
      theme(legend.title = element_text(size = 10),
            legend.text = element_text(size = 12),
            plot.title = element_text(size=16),
            axis.title=element_text(size=14,face="bold"),
            axis.text.x = element_text(angle = 90, hjust = 1),
            legend.key.width = unit(0.5, "cm"),
            legend.key.height = unit(1, "cm")) +
      labs(fill = "IA (14d.)", 
           title = paste0(" Incidencia Acumulada a 14 días en los municipios de ", input$select1),
           subtitle = " A partir del 6 de Octubre.",
           caption = "Fuente: Comunicado COVID, Junta de Andalucía.  ")
    
    
    
  })

  output$distritos_tasa <- renderPlot({
    
    ggplot(datos %>% filter(territorio %in% c("Axarquía", "La Vega", "Costa del Sol", "Valle del Guadalhorce", "Málaga (distrito)", "Serranía")), aes(fecha, tasa_PDIA_14_dias, colour = territorio)) +
      geom_line(size = 1.25) + theme_classic() + scale_y_continuous(name = NULL) + scale_x_date(name = NULL) +
      scale_color_manual(values=c("#e3f5b3", "#ffea97", "#ffc563", "#ed754f", "#AA4D50", "#aaaaaa")) +
      labs(title = " IA a 14 días por distritos",
           subtitle = " A partir del 6 de Octubre",
           caption = "Fuente: Informe COVID-19, Junta de Andalucía.  ") +
      theme(
        plot.title = element_text(color="black", size=15, face="bold"),
        plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
        plot.caption = element_text(color = "black", size = 10, face="italic"),
        legend.title = element_blank(),
        panel.grid.major = element_line(size = 0.5, linetype = 'solid',
                                        colour = "grey"), 
        panel.grid.minor = element_line(size = 0.25, linetype = 'solid',
                                        colour = "grey")) +
      geom_hline(yintercept = 250, color = "black", size = 0.8, linetype = "dashed")
    
    
  })
  
  output$distritos_tasa_mayores <- renderPlot({
    
    ggplot(datos_mayores %>% filter(territorio %in% c("Axarquía", "La Vega", "Costa del Sol", "Valle del Guadalhorce", "Málaga (distrito)", "Serranía")), aes(fecha, tasa_PDIA_14_dias, colour = territorio)) +
      geom_line(size = 1.25) + theme_classic() + scale_y_continuous(name = NULL) + scale_x_date(name = NULL) +
      scale_color_manual(values=c("#e3f5b3", "#ffea97", "#ffc563", "#ed754f", "#AA4D50", "#aaaaaa")) +
      labs(title = " IA a 14 días por distritos en mayores de 65 años",
           subtitle = " A partir del 16 de Octubre",
           caption = "Fuente: Informe COVID-19, Junta de Andalucía.  ") +
      theme(
        plot.title = element_text(color="black", size=15, face="bold"),
        plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
        plot.caption = element_text(color = "black", size = 10, face="italic"),
        legend.title = element_blank(),
        panel.grid.major = element_line(size = 0.5, linetype = 'solid',
                                        colour = "grey"), 
        panel.grid.minor = element_line(size = 0.25, linetype = 'solid',
                                        colour = "grey")) +
      geom_hline(yintercept = 150, color = "black", size = 0.8, linetype = "dashed")
    
    
  })
  
  output$vacunas_1 <- renderPlot({
    
    p1 <- ggplot(una_dosis,aes(x=2, y=value, fill=variable)) +
      geom_bar(stat="identity") +
      coord_polar(theta = "y") +
      xlim(0.5,2.5)+theme_void() + 
      scale_fill_manual(values=c("grey90","#def090")) +
      geom_text(aes(label=paste(value, '%')), position = position_stack(vjust=0.5)) +
      labs(title = "Porcentaje de población con al menos una dosis",
           subtitle = paste("En Andalucía. Población total: 8464411. Actualizado a fecha de ", max(una_dosis$fecha)),
           caption = "Fuente: Comunicado COVID, Junta de Andalucía.") +
      theme(
        plot.title = element_text(color="black", size=15, face="bold"),
        plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
        plot.caption = element_text(color = "black", size = 10, face="italic"),
        legend.position = "none") 
    
    
    p2 <- ggplot(dos_dosis,aes(x=2, y=value, fill=variable)) +
      geom_bar(stat="identity") +
      coord_polar(theta = "y") +
      xlim(0.5,2.5)+theme_void() + 
      scale_fill_manual(values=c("grey90","#18ac5b")) +
      geom_text(aes(label=paste(value, '%')), position = position_stack(vjust=0.5)) +
      labs(title = "Porcentaje de población con pauta completa",
           subtitle = paste("En Andalucía. Población total: 8414240. Actualizado a fecha de ", max(una_dosis$fecha)),
           caption = "Fuente: Comunicado COVID, Junta de Andalucía.") +
      theme(
        plot.title = element_text(color="black", size=15, face="bold"),
        plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
        plot.caption = element_text(color = "black", size = 10, face="italic"),
        legend.position = "none") 
    
    plot_grid(p1,p2, ncol = 2)
    
  })
  
  output$vacunas_2 <- renderDataTable({
    
    vacunas %>% 
      select(fecha, total, poblacion, una_dosis, porc_una_dosis, dos_dosis, porc_dos_dosis) %>% 
      rename(Fecha = fecha,
             `Nº de vacunas administradas `= total,
             `Poblacion` = poblacion,
             `Una dosis` = una_dosis,
             `% con 1 dosis` = porc_una_dosis,
             `Dos dosis` = dos_dosis,
             `% con 2 dosis` = porc_dos_dosis)
    
  })
  
  output$vacunas_3 <- renderPlot({
    
    p1 <- ggplot(una_dosis_malaga,aes(x=2, y=value, fill=variable)) +
      geom_bar(stat="identity") +
      coord_polar(theta = "y") +
      xlim(0.5,2.5)+theme_void() + 
      scale_fill_manual(values=c("grey90","#def090")) +
      geom_text(aes(label=paste(value, '%')), position = position_stack(vjust=0.5)) +
      labs(title = "Porcentaje de población con al menos una dosis",
           subtitle = paste("En Málaga. Población total: 1685920. Actualizado a fecha de ", max(una_dosis_malaga$fecha)),
           caption = "Fuente: Comunicado COVID, Junta de Andalucía.") +
      theme(
        plot.title = element_text(color="black", size=15, face="bold"),
        plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
        plot.caption = element_text(color = "black", size = 10, face="italic"),
        legend.position = "none") 
    
    
    p2 <- ggplot(dos_dosis_malaga,aes(x=2, y=value, fill=variable)) +
      geom_bar(stat="identity") +
      coord_polar(theta = "y") +
      xlim(0.5,2.5)+theme_void() + 
      scale_fill_manual(values=c("grey90","#18ac5b")) +
      geom_text(aes(label=paste(value, '%')), position = position_stack(vjust=0.5)) +
      labs(title = "Porcentaje de población con pauta completa",
           subtitle = paste("En Málaga. Población total: 1685920. Actualizado a fecha de ", max(dos_dosis_malaga$fecha)),
           caption = "Fuente: Comunicado COVID, Junta de Andalucía.") +
      theme(
        plot.title = element_text(color="black", size=15, face="bold"),
        plot.subtitle = element_text(color = "black", size = 10, face = "italic"),
        plot.caption = element_text(color = "black", size = 10, face="italic"),
        legend.position = "none") 
    
    plot_grid(p1,p2, ncol = 2)
    
  })
  
  output$vacunas_4 <- renderDataTable({
    
    vacunas_malaga %>% 
      select(fecha, total, poblacion, una_dosis, porc_una_dosis, dos_dosis, porc_dos_dosis) %>% 
      rename(Fecha = fecha,
             `Nº de vacunas administradas `= total,
             `Poblacion` = poblacion,
             `Una dosis` = una_dosis,
             `% con 1 dosis` = porc_una_dosis,
             `Dos dosis` = dos_dosis,
             `% con 2 dosis` = porc_dos_dosis)
    
  })
  
  output$vacunas_5 <- renderPlot({
    
    levels <- c("12 - 19 años", "20 - 29 años", "30 - 39 años", "40 - 49 años", "50 - 59 años", "60 - 69 años", "70 - 79 años", "≥ 80 años")
    
    ggplot(data = vacunas_edad %>% filter(fecha == max(fecha)), aes(x = factor(edades, levels=levels), y = `% una dosis`, label = paste0(round(`% una dosis`, 2), '%'))) + 
      geom_col(fill = "#def090")+
      geom_col(data = vacunas_edad %>% filter(fecha == max(fecha)), aes(x = factor(edades, levels=levels), y = `% dos dosis`),
               fill = "#18ac5b") + 
      scale_y_continuous(name = NULL, limits = range(0,110), breaks = c(0, 25, 50, 75, 100)) + scale_x_discrete(name = NULL, labels = vacunas_edad$edades) +
      theme_minimal() + coord_flip() + 
      geom_text(position = position_dodge(width = .9),    
                vjust = 0,    
                hjust = -0.25,
                size = 4.1) +
      labs(title = "Vacunación en Andalucía",
           subtitle = paste0("Verde claro: % con una dosis, Verde oscuro: % pauta completa. \n\n Fecha:  ", max(as.Date(vacunas_edad$fecha)),"."),
           caption = "Fuente: Ministerio de Sanidad") +
      theme(
        plot.title = element_text(color="black", size=26, face="bold", hjust = 0.5),
        plot.subtitle = element_text(color = "black", size = 12, face = "italic", hjust = 0.5), 
        plot.caption = element_text(color = "black", size = 12, face="italic"),
        plot.margin=unit(c(1,1,1,1), "cm"),
        axis.text.x = element_text(color = "black", size = 13),
        axis.text.y = element_text(color = "black", size = 13)) 
    
  })
}

shinyApp(ui = ui, server = server)


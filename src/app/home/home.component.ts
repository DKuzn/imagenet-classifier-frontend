import { CommonModule } from '@angular/common';
import { Component, ElementRef, ViewChild } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatGridListModule } from '@angular/material/grid-list';
import { MatInputModule } from '@angular/material/input';
import { MatListModule } from '@angular/material/list';
import { environment } from '../../environments/environment';
import { AuthService } from '../auth.service';
import { LocationService } from '../location.service';
import { PredictionComponent } from '../prediction/prediction.component';
import { UaparserService } from '../uaparser.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    CommonModule,
    MatInputModule,
    MatButtonModule,
    MatGridListModule,
    MatListModule,
    MatCardModule,
    PredictionComponent
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent {
  WIDTH = 0;
  HEIGHT = 0;
  trackWidth = 0;
  trackHeight = 0;
  mediaRecorder: MediaRecorder = {} as MediaRecorder;

  @ViewChild("video")
  public video: ElementRef = {} as ElementRef;

  @ViewChild("canvas")
  public canvas: ElementRef = {} as ElementRef;

  error: any;
  
  public result: ImageClass[] = [];

  constructor(private uaparserService: UaparserService, private locationService: LocationService, private auth: AuthService) { }

  isNotAuth = () => {
    return !this.auth.isAuth;
  }

  async ngAfterViewInit() {
    await this.setupDevices();
  }  

  async setupDevices() {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "environment"
          }
        });
        if (stream) {
          this.video.nativeElement.srcObject = stream;
          this.video.nativeElement.play();
          this.error = null;
          this.getCameraSize(stream.getTracks()[0].getSettings()); // TODO: Find another solution
          this.mediaRecorder = new MediaRecorder(stream, { mimeType: "video/webm" });
        } else {
          this.error = "You have no output video device";
        }
      } catch (e) {
        this.error = e;
      }
    }
  }

  getCameraSize(settings: MediaTrackSettings) {
    let trackWidth = settings.width;
    let trackHeight = settings.height;

    let windowWidth = window.innerWidth;

    if (trackWidth === undefined) this.WIDTH = windowWidth;

    this.WIDTH = trackWidth! < windowWidth ? trackWidth! : windowWidth;

    this.trackWidth = trackWidth!;
    this.trackHeight = trackHeight!;
  }

  onButtonChooseFileClick = () => {
    let fileChooser: any = document.getElementById("fileChooser");
    fileChooser.click();
  }

  async captureImage() {
    this.drawImageToCanvas(this.video.nativeElement);
    let image = this.canvas.nativeElement.toDataURL("image/png");

    let data = this.uaparserService.getAllData();
    let loc: any = await this.locationService.getCurrentLocation();

    let result = {
      image: image,
      location: {
        latitude: loc.coords.latitude,
        longitude: loc.coords.longitude
      },
      device: data
    }

    let body = JSON.stringify(result);

    let response: any = await fetch(`${environment.apiUrl}/classify`, {
      method: "POST",
      mode: "cors", // no-cors, *cors, same-origin
      headers: {
        "Authorization": `Basic ${this.auth.getToken()}`,
        "Accept": "application/json",
        "Content-Type": "application/json"
      },
      body: body
    });

    let classificationResponse: ClassificationResponse = await response.json();
    this.result = classificationResponse.classes;
  }

  drawImageToCanvas(image: any) {
    this.canvas.nativeElement
      .getContext("2d")
      .drawImage(image, 0, 0, this.trackWidth, this.trackHeight);
  }
}

interface ClassificationResponse {
  classes: ImageClass[]
}

interface ImageClass {
  class_name: string
  class_id: number
}
